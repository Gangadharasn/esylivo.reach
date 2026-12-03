import "server-only";

// Optional: any OpenAI-compatible chat API (hosted, or free and local via Ollama / LM Studio).

export function aiEnabled() {
  return Boolean(process.env.AI_BASE_URL && process.env.AI_MODEL);
}

/** One chat completion. Gives up after `timeoutMs`; callers fall back to non-AI text. */
export async function chat(system: string, user: string, timeoutMs = 20_000) {
  const res = await fetch(`${process.env.AI_BASE_URL!.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.AI_API_KEY ? { Authorization: `Bearer ${process.env.AI_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL,
      temperature: 0.5,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("AI returned an empty reply");
  return text.replace(/^["']|["']$/g, "");
}

// AI steps on the way to a page or a send give up after this; the template versions are used instead.
const AI_FAST_MS = 8_000;

/** A 3-sentence resume summary aimed at this job. Returns null if AI is off or fails. */
export async function aiSummary(input: { profileText: string; job: string }) {
  if (!aiEnabled()) return null;
  try {
    return await chat(
      "You write resume summaries. 3 sentences, at most 70 words, first person implied (no 'I'), factual: use only facts from the candidate profile. No markdown.",
      `Candidate profile:\n${input.profileText}\n\nJob post:\n${input.job.slice(0, 3000)}\n\nWrite the summary tailored to this job.`,
      // Resume previews and sends wait on this: never hold them long; the built-in summary is fine.
      AI_FAST_MS,
    );
  } catch (err) {
    console.error("[ai] summary failed", err);
    return null;
  }
}

/**
 * A short application email written from the job description. Uses only facts from the
 * candidate profile. Returns null if AI is off or fails (callers fall back to the template).
 */
export async function aiEmail(input: { profileText: string; job: string; jobTitle: string; company: string; recipient: string; signature: string; points: string }) {
  if (!aiEnabled()) return null;
  try {
    const body = await chat(
      "You write short job application emails sent to a recruiter with a tailored resume attached. " +
        "Plain text, no markdown, no subject line, no placeholders in brackets. 110-160 words. Warm and professional, not generic. " +
        "Mention the role and company, and 2-3 specific requirements from the job description that the candidate's profile actually shows. " +
        "Never invent experience, numbers or employers. After a short opening paragraph, include the candidate's summary points exactly as given (one per line, keeping the • bullets). Mention that the resume is attached. End with exactly the signature given.",
      `Recipient name (may be empty): ${input.recipient}\nRole: ${input.jobTitle}\nCompany: ${input.company}\n\nCandidate profile:\n${input.profileText}\n\nJob description:\n${input.job.slice(0, 3500)}\n\nSummary points (include exactly):\n${input.points}\n\nSignature:\n${input.signature}`,
      AI_FAST_MS,
    );
    return body.length > 60 ? body : null;
  } catch (err) {
    console.error("[ai] email failed", err);
    return null;
  }
}

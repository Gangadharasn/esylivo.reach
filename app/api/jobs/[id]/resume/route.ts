import { getCurrentUser } from "@/lib/auth";
import { buildResume } from "@/lib/outreach";
import { prisma } from "@/lib/prisma";
import { hasPaidFor, resumeVersion } from "@/lib/resume-download";

// The tailored resume for one job post ("general" = untailored).
//  - By default: a free preview, shown inline and stamped "PREVIEW".
//  - ?download=1: the clean PDF as a file, only once this exact version has been paid for
//    (downloadResumeAction takes the credit first).
// ?template=<id> uses another layout without changing the saved choice.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const post =
    id === "general" ? { content: "", jobTitle: "" } : await prisma.jobPost.findFirst({ where: { id, userId: user.id } });
  if (!post) return new Response("Not found", { status: 404 });

  const search = new URL(request.url).searchParams;
  const template = search.get("template") ?? undefined;
  const download = search.get("download") === "1";

  if (download && !(await hasPaidFor(user.id, resumeVersion(user, post, template)))) {
    return new Response("Download this resume from the app first: it uses credit from your wallet.", { status: 402 });
  }

  const { pdf, fileName } = await buildResume(user, post, { template, watermark: !download });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${download ? fileName : fileName.replace(/\.pdf$/i, "-preview.pdf")}"`,
      "Cache-Control": "no-store",
    },
  });
}

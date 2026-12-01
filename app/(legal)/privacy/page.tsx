import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy", description: "How Esylivo JobHunt collects, uses and protects your data." };

const UPDATED = "30 November 2026";
const CONTACT = "esylivo@gmail.com";

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="text-sm text-slate-500">Last updated: {UPDATED}</p>
      <p>
        Esylivo JobHunt (“we”, “us”) helps you find jobs on LinkedIn, Naukri, Indeed and Foundit and apply with a resume tailored to each job. This policy
        explains what we collect, why, and the choices you have. Questions: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account details:</strong> your name, email address and, if you sign in with Google, your Google account ID and profile picture. If you use a
          password, we store only a secure hash of it.
        </li>
        <li>
          <strong>Profile and resume:</strong> what you enter, such as your headline, contact details, skills, experience, education, projects and
          certifications.
        </li>
        <li>
          <strong>Job search data:</strong> your keywords and preferences, and the public job posts we find for you (including any contact details the
          poster published).
        </li>
        <li>
          <strong>Applications:</strong> the recipient, subject and text of applications you send, and whether they were delivered.
        </li>
        <li>
          <strong>Gmail access (only if you connect it):</strong> an access token that lets us send email from your Gmail. See “Google user data” below.
        </li>
        <li>
          <strong>Billing:</strong> your plan, credit balance and payment status. Card, UPI and payment details are handled by our payment provider,
          Dodo Payments; we never see your card number.
        </li>
        <li>
          <strong>Usage:</strong> when you sign in, the searches you run, and basic technical logs used to keep the service secure and working.
        </li>
      </ul>

      <h2>Google user data</h2>
      <p>If you choose “Continue with Google” or “Connect Gmail”, we request:</p>
      <ul>
        <li>
          <strong>Your basic profile and email address</strong> (<code>openid</code>, <code>email</code>, <code>profile</code>): to create your account and
          sign you in.
        </li>
        <li>
          <strong>Permission to send email on your behalf</strong> (<code>gmail.send</code>): only to send the job applications you write or approve, from
          your own Gmail address, with your resume attached. This includes automatic applications only if you turn on auto-apply.
        </li>
      </ul>
      <p>
        <strong>We cannot and do not read, search, download or delete any email in your mailbox.</strong> The <code>gmail.send</code> permission only allows
        sending. We store the access token encrypted, use it only to send the emails described above, and never share it.
      </p>
      <p>
        Esylivo JobHunt&apos;s use and transfer of information received from Google APIs to any other app will adhere to the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements. We do not use Google user data for advertising, do not sell it, do not let humans read it (except with
        your permission, for security, or where the law requires), and do not use it to train AI models.
      </p>
      <p>
        You can disconnect Gmail at any time in <strong>Settings → Disconnect</strong>, which deletes the stored token and revokes our access. You can also
        remove access from your{" "}
        <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">
          Google Account permissions
        </a>
        .
      </p>

      <h2>How we use your data</h2>
      <ul>
        <li>To search job sites for you and show you matching jobs with a match score.</li>
        <li>To build a resume tailored to each job, and to write and send applications you approve.</li>
        <li>To run interview practice and resume (ATS) checks you request.</li>
        <li>To manage your plan, credits, referrals and payments.</li>
        <li>To keep the service secure, prevent abuse and fix problems.</li>
      </ul>
      <p>We do not sell your personal data and we do not show you ads.</p>

      <h2>Who we share it with</h2>
      <p>Only the service providers we need to run Esylivo JobHunt, each under its own privacy and security terms:</p>
      <ul>
        <li>
          <strong>MongoDB Atlas</strong> (database) and <strong>Vercel</strong> (hosting).
        </li>
        <li>
          <strong>Apify</strong>, which runs job searches. It receives your search keywords and location, not your profile.
        </li>
        <li>
          <strong>Google</strong>, for sign-in and to send email through your Gmail.
        </li>
        <li>
          <strong>Dodo Payments</strong>, for payments.
        </li>
        <li>
          <strong>An AI provider</strong>, only if AI features are enabled. It receives your profile and the job description to write a resume summary or
          application email. It never receives any Google user data.
        </li>
        <li>
          <strong>Recruiters you apply to</strong> receive the email and resume you send them.
        </li>
      </ul>
      <p>We may also disclose data if required by law.</p>

      <h2>Security and retention</h2>
      <p>
        Data is sent over HTTPS. Passwords are hashed, and email passwords and Gmail tokens are encrypted at rest. We keep your data while your account is
        open. When you ask us to delete your account, we delete your profile, jobs, applications and tokens within 30 days, except records we must keep
        for tax or legal reasons.
      </p>

      <h2>Your choices and rights</h2>
      <ul>
        <li>View and edit your profile at any time in the app.</li>
        <li>Disconnect Gmail in Settings, or turn off automatic search and auto-apply.</li>
        <li>
          Ask for a copy of your data, a correction, or deletion of your account by emailing <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        We use only essential cookies: one to keep you signed in, a short-lived one during Google sign-in, and one that remembers a referral link for 30
        days. We do not use advertising or tracking cookies.
      </p>

      <h2>Children</h2>
      <p>Esylivo JobHunt is for job seekers aged 18 and over. We do not knowingly collect data from children.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we will update the date above and, for important changes, tell you by email or in the app.</p>

      <h2>Contact</h2>
      <p>
        Esylivo · <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>
    </>
  );
}

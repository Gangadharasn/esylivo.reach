import type { Metadata } from "next";

import { FREE_CREDIT_USD, TOPUP_UNIT_USD } from "@/lib/pricing";

export const metadata: Metadata = { title: "Terms of Service", description: "The terms for using Esylivo JobHunt." };

const UPDATED = "30 November 2026";
const CONTACT = "esylivo@gmail.com";

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="text-sm text-slate-500">Last updated: {UPDATED}</p>
      <p>
        These terms apply to your use of Esylivo JobHunt (the “Service”), run by Esylivo. By creating an account you agree to them. If you don&apos;t agree,
        please don&apos;t use the Service.
      </p>

      <h2>1. The Service</h2>
      <p>
        Esylivo JobHunt searches public job listings and hiring posts on third-party sites, shows them to you with a match score, builds tailored resumes,
        and helps you send applications from your own email account. Esylivo is <strong>not affiliated with LinkedIn, Naukri, Indeed or Foundit</strong>. We
        don&apos;t guarantee that any listing is accurate, still open, or that you will get an interview or a job.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>You must be at least 18 and give accurate information.</li>
        <li>Keep your login secure. You are responsible for activity on your account.</li>
        <li>One person per account. Don&apos;t share or resell access.</li>
      </ul>

      <h2>3. Sending applications</h2>
      <p>
        Applications are sent from <strong>your</strong> email account, in your name, and you are responsible for them. You agree to:
      </p>
      <ul>
        <li>Only apply to jobs you are genuinely interested in and qualified to be considered for.</li>
        <li>Keep your profile truthful. Don&apos;t claim skills, jobs or qualifications you don&apos;t have.</li>
        <li>Not use the Service to send spam, bulk marketing or anything unrelated to job applications.</li>
        <li>Respect recruiters who ask not to be contacted.</li>
      </ul>
      <p>
        The Service limits how many emails you send per day and won&apos;t email the same recruiter twice within 30 days, to protect your email account and
        recruiters. Your email provider&apos;s own rules and limits also apply.
      </p>

      <h2>4. Credits, plans and payments</h2>
      <ul>
        <li>Job searches use credits. New accounts receive ${FREE_CREDIT_USD} of free credit.</li>
        <li>
          You can add credit to your wallet at any time, from ${TOPUP_UNIT_USD}, as a one-time payment through Dodo Payments. There is no subscription and
          nothing renews. Credit doesn&apos;t expire while your account is open.
        </li>
        <li>Credits have no cash value, can&apos;t be transferred, and aren&apos;t refundable except where the law requires.</li>
        <li>
          If you subscribed to the earlier monthly Pro plan, you can cancel it at any time from the Wallet page. You keep it until the end of the period you
          paid for. We don&apos;t refund partial months.
        </li>
        <li>We may change prices with at least 30 days&apos; notice; changes apply to credit you add after the change.</li>
      </ul>

      <h2>5. Referrals</h2>
      <p>
        You can invite others with your referral link. When someone who signed up with your link makes their first successful payment, you receive the
        referral credit shown in the app, once per person. Self-referrals, fake accounts or other abuse void the reward, and we may remove credit gained
        that way. We may change or end the referral programme at any time; rewards already earned are kept.
      </p>

      <h2>6. Acceptable use</h2>
      <p>Don&apos;t misuse the Service. In particular, don&apos;t:</p>
      <ul>
        <li>Try to access other users&apos; data, or attack, overload or reverse-engineer the Service.</li>
        <li>Use it to harass anyone, or to collect contact details for purposes other than applying for jobs.</li>
        <li>Break the law, or the terms of the job sites or email providers you use.</li>
      </ul>
      <p>We may suspend or close accounts that break these terms.</p>

      <h2>7. Your content</h2>
      <p>
        You own your profile, resume and messages. You give us permission to store and process them only to provide the Service to you, as described in our{" "}
        <a href="/privacy">Privacy Policy</a>.
      </p>

      <h2>8. Disclaimers and liability</h2>
      <p>
        The Service is provided “as is”. We work hard to keep it running and accurate, but we don&apos;t promise it will always be available or error-free,
        and job listings come from third parties we don&apos;t control. To the extent the law allows, Esylivo is not liable for indirect or consequential
        losses, and our total liability to you is limited to the amount you paid us in the 3 months before the claim.
      </p>

      <h2>9. Closing your account</h2>
      <p>
        You can stop using the Service at any time and ask us to delete your account by emailing <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>

      <h2>10. Changes and law</h2>
      <p>
        We may update these terms; we&apos;ll change the date above and tell you about important changes. These terms are governed by the laws of India, and
        the courts of Bengaluru, Karnataka have jurisdiction.
      </p>

      <h2>Contact</h2>
      <p>
        Esylivo · <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>
    </>
  );
}

import type { Metadata } from "next";
import { ContactLine, LegalLayout, OperatorName } from "@/components/legal/legal-layout";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What PaySplit collects, including Google account data, why, where it is stored, who it is shared with, and how to have it deleted.",
};

export default function PrivacyPage() {
  return (
    <LegalLayout title="Privacy policy" updated="11 December 2026">
      <section>
        <h2>About this policy</h2>
        <p>
          PaySplit (&ldquo;the app&rdquo;, at pay-split-jet.vercel.app) is a web application that lets you
          set rules for dividing your salary between savings and other people, sends each part to its
          destination, and keeps a record of every movement. It is operated by <OperatorName />. The app
          runs on its payment providers&apos; <strong>test mode</strong> (sandboxes), so no real money moves.
        </p>
        <p className="mt-3">
          This policy explains what personal information the app collects, how it is used, stored and
          shared, how long it is kept, and how you can have it deleted.
        </p>
      </section>

      <section>
        <h2>Google user data we access</h2>
        <p>
          If you choose <strong>Continue with Google</strong>, the app uses Google Sign-In (OAuth 2.0) and
          requests only these basic scopes: <code>openid</code>, <code>email</code> and{" "}
          <code>profile</code>. From these we receive:
        </p>
        <ul>
          <li>your Google account email address,</li>
          <li>your name,</li>
          <li>your profile picture, and</li>
          <li>a Google account identifier, so we can recognise you when you return.</li>
        </ul>
        <p className="mt-3">
          We do <strong>not</strong> request or access your Gmail, Google Drive, Calendar, Contacts or any
          other Google service or data.
        </p>
      </section>

      <section>
        <h2>How we use Google user data</h2>
        <ul>
          <li>To create your PaySplit account and sign you in.</li>
          <li>To show your name in the app and to attach your rules, transfers and records to your account.</li>
          <li>To send you nothing else: we do not use it for advertising, profiling or marketing.</li>
        </ul>
        <p className="mt-3">
          Google user data is used only to provide and improve the features you see in the app. It is never
          sold, never used to train advertising systems, and never transferred to anyone except as
          described below.
        </p>
      </section>

      <section>
        <h2>Other information we collect</h2>
        <ul>
          <li>
            <strong>If you sign up with email:</strong> your email address and a password. Passwords are
            stored hashed, never in plain text.
          </li>
          <li>
            <strong>What you add in the app:</strong> recipient labels and bank account details (bank,
            account number, account name), your split rules, and the salary amounts, transfers and ledger
            entries the app records.
          </li>
          <li>
            <strong>Technical data:</strong> a session cookie that keeps you signed in (it expires after 7
            days), and basic request details such as IP address and browser, used to secure your session.
            We do not use advertising or analytics cookies.
          </li>
        </ul>
      </section>

      <section>
        <h2>How your data is stored and protected</h2>
        <p>
          Your data is stored in a PostgreSQL database hosted by <strong>Neon</strong>, and the app is
          hosted on <strong>Vercel</strong>. Data is sent over HTTPS, sessions are stored server-side, access
          to the database is limited to the app, and payment webhooks are verified with a cryptographic
          signature. No system is perfectly secure, and this is a demonstration project, so please do not
          enter real bank details.
        </p>
      </section>

      <section>
        <h2>Who we share data with</h2>
        <ul>
          <li>
            <strong>Neon and Vercel</strong> process data on our behalf to store it and run the app.
          </li>
          <li>
            <strong>Our payment provider</strong> (HePaid, or Paystack when it is selected) receives the
            recipient account details and transfer amounts needed to make transfers, and your name and
            email address to open your dedicated account (all in test mode for this demo). If you open a
            dedicated account, the BVN or NIN you enter is sent to the provider to do so and is{" "}
            <strong>not stored by PaySplit</strong>.
          </li>
          <li>
            <strong>Our identity-verification provider</strong> (Dojah, sandbox) receives the BVN or NIN you
            enter and a selfie you take, to confirm it is you. PaySplit keeps only the ID type, its last 4
            digits and the result, never the number or the photo.
          </li>
          <li>
            <strong>Our email provider</strong> (ZeptoMail) receives your email address and the text of
            notifications we send you, such as a completed split or a failed transfer.
          </li>
          <li>
            We may disclose information if the law requires it. We do not sell or rent your data, and we do
            not share it with anyone else.
          </li>
        </ul>
        <p className="mt-3">
          PaySplit&apos;s use and transfer of information received from Google APIs adheres to the{" "}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noreferrer"
          >
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
      </section>

      <section>
        <h2>How long we keep it, and deleting it</h2>
        <p>
          We keep your data for as long as your account exists. To delete your account and all data linked
          to it, including the Google data above, email <ContactLine /> from the address on your account.
          We will delete it within 30 days. Because the app is a demo, accounts that have been inactive for
          a long period may also be removed.
        </p>
        <p className="mt-3">
          You can also withdraw PaySplit&apos;s access to your Google account at any time at{" "}
          <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">
            myaccount.google.com/permissions
          </a>
          . After that, PaySplit can no longer sign you in with Google.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can ask us for a copy of the personal data we hold about you, ask us to correct it, or ask us
          to delete it, by contacting <ContactLine />.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          If this policy changes, the date at the top will change. Questions about it can go to{" "}
          <ContactLine />.
        </p>
      </section>
    </LegalLayout>
  );
}

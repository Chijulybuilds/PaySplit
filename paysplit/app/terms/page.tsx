import type { Metadata } from "next";
import { ContactLine, LegalLayout } from "@/components/legal/legal-layout";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for using the PaySplit demo.",
};

export default function TermsPage() {
  return (
    <LegalLayout title="Terms of service" updated="11 December 2026">
      <section>
        <p>
          By creating an account or using PaySplit you agree to these terms. If you do not agree, please do
          not use the app.
        </p>
      </section>

      <section>
        <h2>What PaySplit is</h2>
        <p>
          PaySplit lets you define rules for dividing a salary between savings and other people, and records
          each movement. This is a <strong>demonstration build running on payment-provider test mode</strong>. No
          real money is moved, held or guaranteed, and balances shown are test data.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>You are responsible for activity on your account and for keeping your sign-in secure.</li>
          <li>Provide accurate information, and only add bank accounts you are allowed to use.</li>
          <li>Do not misuse the app, attempt to break it, or use it for anything unlawful.</li>
        </ul>
      </section>

      <section>
        <h2>No warranty</h2>
        <p>
          The app is provided &ldquo;as is&rdquo;, without promises that it will be available, error free or
          suitable for any purpose. It is not financial advice. Please do not rely on it for real payments.
        </p>
      </section>

      <section>
        <h2>Liability</h2>
        <p>
          To the extent the law allows, the developer is not liable for losses arising from use of this
          demonstration app.
        </p>
      </section>

      <section>
        <h2>Ending your use</h2>
        <p>
          You can stop using PaySplit at any time and ask for your account to be deleted by contacting{" "}
          <ContactLine />. We may suspend access to protect the service. See also our{" "}
          <a href="/privacy">privacy policy</a>.
        </p>
      </section>
    </LegalLayout>
  );
}

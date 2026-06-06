import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [{ title: "Privacy Policy — NEBC CRM" }],
  }),
  component: PrivacyPolicy,
});

function PrivacyPolicy() {
  return (
    <div className="container mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
      <p className="text-muted-foreground mb-8">
        Effective Date: June 6, 2026
      </p>

      <div className="space-y-8">
        <section>
          <p>
            New Estate Baptist Church (NEBC), Akure operates this Church
            Relationship Management (CRM) system for internal ministry,
            leadership coordination, and administrative purposes.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Data Controller</h2>
          <p className="mt-2">
            New Estate Baptist Church (NEBC), Akure
            <br />
            Opposite Fanibi Post, Fanibi, via Champion Junction
            <br />
            Akure, Ondo State, Nigeria
            <br />
            newestatebaptistchurch@gmail.com
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Information We Collect</h2>
          <ul className="list-disc ml-6 mt-2 space-y-1">
            <li>Full name</li>
            <li>Email address</li>
            <li>Phone number</li>
            <li>Date of birth</li>
            <li>Gender</li>
            <li>Marital status</li>
            <li>Residential address</li>
            <li>Occupation</li>
            <li>Wedding anniversary</li>
            <li>Department and unit information</li>
            <li>Authentication data (Google / email login)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">How We Use Data</h2>
          <ul className="list-disc ml-6 mt-2 space-y-1">
            <li>Church administration and member coordination</li>
            <li>Leadership and departmental management</li>
            <li>Internal communication</li>
            <li>User authentication and security</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Data Sharing</h2>
          <p className="mt-2">
            Data is strictly restricted to authorized NEBC leadership and
            approved ministry personnel. It is not sold or shared externally.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Security</h2>
          <p className="mt-2">
            We use Supabase and secure authentication systems (including Google
            OAuth) to protect user data. Reasonable technical safeguards are
            applied to prevent unauthorized access.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Contact</h2>
          <p className="mt-2">
            newestatebaptistchurch@gmail.com
          </p>
        </section>
      </div>
    </div>
  );
}

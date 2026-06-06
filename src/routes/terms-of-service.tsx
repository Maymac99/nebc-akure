import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/terms-of-service")({
  head: () => ({
    meta: [{ title: "Terms of Service — NEBC Akure CRM" }],
  }),
  component: TermsOfService,
});

function TermsOfService() {
  return (
    <div className="container mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-4xl font-bold mb-2">Terms of Service</h1>
      <p className="text-muted-foreground mb-8">
        Effective Date: June 6, 2026
      </p>

      <div className="space-y-8">
        <section>
          <p>
            Welcome to the New Estate Baptist Church, Akure (NEBC Akure) Church
            Relationship Management (CRM) System. These Terms of Service
            ("Terms") govern access to and use of the CRM platform operated by
            New Estate Baptist Church (NEBC), Akure.
          </p>

          <p className="mt-4">
            By accessing, registering for, or using the CRM, you agree to be
            bound by these Terms. If you do not agree with these Terms, you
            should not access or use the platform.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            1. About the CRM
          </h2>

          <p>
            The NEBC CRM is an internal church management platform developed for
            administrative, leadership, ministry coordination, communication,
            and record-keeping purposes.
          </p>

          <p className="mt-3">
            The platform is intended solely for authorized church-related
            activities and may not be used for personal, commercial, political,
            or unlawful purposes.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            2. Eligibility and Access
          </h2>

          <p>
            Access to the CRM is restricted to authorized individuals approved
            by New Estate Baptist Church Akure.
          </p>

          <p className="mt-3">
            Authorized users may include:
          </p>

          <ul className="list-disc ml-6 mt-3 space-y-2">
            <li>Church Leaders</li>
            <li>Pastors</li>
            <li>Church Officers</li>
            <li>Department Heads</li>
            <li>Ministry Leaders</li>
            <li>Administrative Personnel</li>
            <li>Approved Media Unit Members</li>
            <li>Other Users Authorized by Church Management</li>
          </ul>

          <p className="mt-3">
            NEBC reserves the right to grant, restrict, suspend, or revoke
            access at its sole discretion.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            3. User Accounts
          </h2>

          <p>
            User accounts may be created through:
          </p>

          <ul className="list-disc ml-6 mt-3 space-y-2">
            <li>Email and password registration.</li>
            <li>Google Sign-In authentication.</li>
            <li>Administrator-created accounts.</li>
          </ul>

          <p className="mt-3">
            Users are responsible for maintaining the confidentiality of their
            login credentials and for all activities conducted through their
            accounts.
          </p>

          <p className="mt-3">
            Users must promptly notify church administrators if they suspect
            unauthorized access to their accounts.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            4. Acceptable Use
          </h2>

          <p>
            Users agree to use the CRM responsibly and in a manner consistent
            with the mission, values, and administrative needs of NEBC.
          </p>

          <p className="mt-3">
            Users shall not:
          </p>

          <ul className="list-disc ml-6 mt-3 space-y-2">
            <li>Access data without authorization.</li>
            <li>Share confidential church information improperly.</li>
            <li>Attempt to bypass security controls.</li>
            <li>Upload malicious software or harmful content.</li>
            <li>Use the CRM for personal business activities.</li>
            <li>Interfere with system operations.</li>
            <li>Misrepresent their identity or authority.</li>
            <li>Use church information for political campaigning.</li>
            <li>Engage in any unlawful activity through the platform.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            5. Confidentiality Obligations
          </h2>

          <p>
            Information contained within the CRM is confidential and intended
            solely for authorized church purposes.
          </p>

          <p className="mt-3">
            Users agree not to disclose, copy, distribute, export, publish, or
            otherwise share member information except where expressly authorized
            by church leadership.
          </p>

          <p className="mt-3">
            This confidentiality obligation continues even after a user ceases
            to hold a leadership position or loses access to the CRM.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            6. Data Ownership
          </h2>

          <p>
            All records, content, information, databases, reports, user data,
            ministry records, and administrative information contained within
            the CRM remain the exclusive property of New Estate Baptist Church,
            Akure.
          </p>

          <p className="mt-3">
            Access to data does not transfer ownership rights to any user.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            7. Privacy and Data Protection
          </h2>

          <p>
            The collection, processing, storage, and protection of personal
            information are governed by the NEBC Privacy Policy and applicable
            Nigerian data protection laws.
          </p>

          <p className="mt-3">
            By using the CRM, users acknowledge and consent to the processing of
            information necessary for church administration and ministry
            activities.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            8. System Availability
          </h2>

          <p>
            NEBC will make reasonable efforts to maintain system availability
            but does not guarantee uninterrupted access.
          </p>

          <p className="mt-3">
            Maintenance, updates, technical failures, internet disruptions, or
            third-party service outages may temporarily affect availability.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            9. Third-Party Services
          </h2>

          <p>
            The CRM may utilize third-party services, including but not limited
            to:
          </p>

          <ul className="list-disc ml-6 mt-3 space-y-2">
            <li>Supabase</li>
            <li>Google Authentication Services</li>
            <li>Cloud Hosting Infrastructure Providers</li>
          </ul>

          <p className="mt-3">
            Use of such services may be subject to their respective terms and
            privacy practices.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            10. Suspension and Termination
          </h2>

          <p>
            NEBC may suspend, restrict, or permanently terminate access where a
            user:
          </p>

          <ul className="list-disc ml-6 mt-3 space-y-2">
            <li>Violates these Terms.</li>
            <li>Misuses church information.</li>
            <li>Compromises system security.</li>
            <li>Acts contrary to church policies.</li>
            <li>Ceases to hold an authorized role.</li>
          </ul>

          <p className="mt-3">
            Termination of access does not affect confidentiality obligations.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            11. Disclaimer of Warranties
          </h2>

          <p>
            The CRM is provided on an "as available" and "as is" basis.
          </p>

          <p className="mt-3">
            To the fullest extent permitted by law, NEBC disclaims all
            warranties, whether express or implied, regarding the operation,
            availability, reliability, or fitness of the platform for a
            particular purpose.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            12. Limitation of Liability
          </h2>

          <p>
            To the extent permitted by law, NEBC shall not be liable for any
            indirect, incidental, consequential, special, or punitive damages
            arising from the use of the CRM.
          </p>

          <p className="mt-3">
            Users acknowledge that the platform is primarily a church
            administrative tool and not a commercial service.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            13. Amendments
          </h2>

          <p>
            NEBC may update these Terms from time to time. Updated versions
            become effective upon publication within the CRM platform.
          </p>

          <p className="mt-3">
            Continued use of the CRM after updates constitutes acceptance of the
            revised Terms.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            14. Governing Law
          </h2>

          <p>
            These Terms shall be governed and interpreted in accordance with the
            laws of the Federal Republic of Nigeria.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-3">
            15. Contact Information
          </h2>

          <div className="rounded-lg border p-4">
            <p>
              <strong>New Estate Baptist Church (NEBC), Akure</strong>
            </p>
            <p>
              Opposite Fanibi Post, Fanibi, via Champion Junction
            </p>
            <p>Akure, Ondo State, Nigeria</p>
            <p>Email: newestatebaptistchurchakure@gmail.com</p>
          </div>
        </section>
      </div>
    </div>

  );
}

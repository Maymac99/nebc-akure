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
            This CRM is operated by New Estate Baptist Church (NEBC), Akure for
            internal church administration and leadership coordination.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Access</h2>
          <p className="mt-2">
            Access is limited to authorized church leaders and approved media
            unit members. NEBC reserves the right to grant or revoke access at
            any time.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Acceptable Use</h2>
          <ul className="list-disc ml-6 mt-2 space-y-1">
            <li>Use only for church administration</li>
            <li>No unauthorized data sharing</li>
            <li>No misuse of member information</li>
            <li>No external or commercial usage</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Data Ownership</h2>
          <p className="mt-2">
            All data belongs to NEBC and remains the property of the church at
            all times.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Account Security</h2>
          <p className="mt-2">
            Users are responsible for securing their login credentials. Google
            and email authentication may be used for access control.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Termination</h2>
          <p className="mt-2">
            NEBC may suspend or revoke access for misuse, policy violations, or
            administrative reasons.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Limitation</h2>
          <p className="mt-2">
            This system is provided for internal church use only and not for
            commercial service guarantees.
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

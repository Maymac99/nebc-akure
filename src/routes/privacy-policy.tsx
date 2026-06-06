import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [{ title: "Privacy Policy — NEBC Akure CRM" }],
  }),
  component: PrivacyPolicy,
});

function PrivacyPolicy() {
  return (
  <div className="container mx-auto max-w-4xl px-6 py-12">
  <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
  <p className="text-muted-foreground mb-8"> Effective Date: June 6, 2026 </p>
  <div className="space-y-8">
    <section>
      <p> New Estate Baptist Church (NEBC), Akure ("NEBC", "we", "our", or "us") is committed to protecting the privacy, confidentiality, and security of information entrusted to us through the NEBC Church Relationship Management (CRM) System. </p>
      <p className="mt-4"> This Privacy Policy explains how we collect, use, store, protect, and disclose personal information relating to church leaders, officers, department heads, ministry leaders, media unit members, and authorized users of the CRM platform. </p>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 1. Data Controller </h2>
      <p> The data controller for information processed through this CRM is: </p>
      <div className="mt-4 rounded-lg border p-4">
        <p>
          <strong>New Estate Baptist Church (NEBC), Akure</strong>
        </p>
        <p>Opposite Fanibi Post, Fanibi, via Champion Junction</p>
        <p>Akure, Ondo State, Nigeria</p>
        <p>Email: newestatebaptistchurch@gmail.com</p>
      </div>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 2. Information We Collect </h2>
      <p> We may collect and maintain the following information: </p>
      <ul className="list-disc ml-6 mt-3 space-y-2">
        <li>Full Name</li>
        <li>Email Address</li>
        <li>Phone Number</li>
        <li>Date of Birth</li>
        <li>Gender</li>
        <li>Marital Status</li>
        <li>Residential Address</li>
        <li>Occupation</li>
        <li>Wedding Anniversary Information</li>
        <li>Department Membership</li>
        <li>Church Unit Membership</li>
        <li>Authentication Information</li>
        <li>Google Login Information (where applicable)</li>
        <li>Administrative Activity Logs</li>
        <li>System Usage Information</li>
      </ul>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 3. How Information Is Collected </h2>
      <ul className="list-disc ml-6 space-y-2">
        <li>Directly from users.</li>
        <li>Through administrator-created accounts.</li>
        <li>Through Google Sign-In authentication.</li>
        <li>Through updates made by authorized church officers.</li>
        <li>Through interactions with the CRM platform.</li>
      </ul>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 4. Purpose of Processing </h2>
      <p> Personal information is processed solely for legitimate church administration and ministry purposes, including: </p>
      <ul className="list-disc ml-6 mt-3 space-y-2">
        <li>Maintaining leadership and ministry records.</li>
        <li>Managing departments and church units.</li>
        <li>Facilitating communication among authorized users.</li>
        <li>Supporting church administration.</li>
        <li>Managing user authentication and access control.</li>
        <li>Protecting the security and integrity of the CRM.</li>
      </ul>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 5. Legal Basis for Processing </h2>
      <p> NEBC processes personal information on the basis of legitimate organizational interests, consent where applicable, compliance with applicable laws, and the administration of church activities and membership records. </p>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 6. Data Sharing </h2>
      <p> Personal information contained within the CRM is intended for internal church administration and is not sold, rented, or disclosed to external organizations for commercial purposes. </p>
      <p className="mt-3"> Access is limited to authorized church leaders, officers, administrators, department heads, ministry leaders, and approved media unit members as determined by NEBC. </p>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 7. Cloud Hosting and Third-Party Services </h2>
      <p> The CRM may utilize trusted third-party service providers, including: </p>
      <ul className="list-disc ml-6 mt-3 space-y-2">
        <li>Supabase (database and infrastructure services)</li>
        <li>Google Authentication services</li>
        <li>Cloud hosting and security providers</li>
      </ul>
      <p className="mt-3"> Such providers may process information solely for the purpose of providing technical services necessary for the operation of the CRM. </p>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 8. Data Security </h2>
      <p> NEBC implements reasonable administrative, organizational, and technical safeguards to protect personal information against unauthorized access, disclosure, alteration, or destruction. </p>
      <p className="mt-3"> However, no electronic storage or internet transmission method can be guaranteed to be completely secure. </p>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 9. Data Retention </h2>
      <p> Information will be retained for as long as reasonably necessary for church administration, legal compliance, historical church records, and ministry purposes unless deletion is required by applicable law. </p>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 10. Rights of Individuals </h2>
      <p> Subject to applicable law, individuals may request: </p>
      <ul className="list-disc ml-6 mt-3 space-y-2">
        <li>Access to personal information.</li>
        <li>Correction of inaccurate information.</li>
        <li>Deletion where appropriate.</li>
        <li>Restriction of processing.</li>
        <li>Information regarding how data is used.</li>
      </ul>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 11. Children's Information </h2>
      <p> Because church family records may include minors, NEBC may process limited information relating to children as part of family, household, and membership administration. </p>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 12. Changes to This Policy </h2>
      <p> NEBC may update this Privacy Policy from time to time. Updated versions become effective upon publication within the CRM platform. </p>
    </section>
    <section>
      <h2 className="text-2xl font-semibold mb-3"> 13. Contact Us </h2>
      <p> Questions regarding this Privacy Policy may be directed to: </p>
      <div className="mt-4 rounded-lg border p-4">
        <p>
          <strong>New Estate Baptist Church (NEBC), Akure</strong>
        </p>
        <p>Email: newestatebaptistchurch@gmail.com</p>
        <p>Akure, Ondo State, Nigeria</p>
      </div>
    </section>
  </div>
</div>
  );
}

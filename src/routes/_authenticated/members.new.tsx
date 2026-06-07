import { createFileRoute } from "@tanstack/react-router";
import { MemberForm } from "@/components/member-form";

export const Route = createFileRoute("/_authenticated/members/new")({
  head: () => ({ meta: [{ title: "New member — Nebc Akure CRM" }] }),
  component: () => <MemberForm />,
});
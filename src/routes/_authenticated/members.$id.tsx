import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MemberForm } from "@/components/member-form";
import { getMember } from "@/lib/members.functions";

export const Route = createFileRoute("/_authenticated/members/$id")({
  head: () => ({ meta: [{ title: "Edit member — Nebc Akure CRM" }] }),
  component: EditMember,
});

function EditMember() {
  const { id } = Route.useParams();
  const fn = useServerFn(getMember);
  const { data, isLoading } = useQuery({ queryKey: ["member", id], queryFn: () => fn({ data: { id } }) });
  if (isLoading) return <div className="p-8 text-muted-foreground">Loading…</div>;
  if (!data) return <div className="p-8">Not found.</div>;
  return <MemberForm member={data as any} />;
}
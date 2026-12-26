import { redirect } from "next/navigation";
import { requireWorkspace } from "@/lib/access";
import { TeamPanel } from "@/components/console";
export const dynamic = "force-dynamic";
export default async function Team() {
  const me = await requireWorkspace();
  if (!me) redirect("/");
  return <TeamPanel me={me} />;
}

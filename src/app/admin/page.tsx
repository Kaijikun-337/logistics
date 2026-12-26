import { redirect } from "next/navigation";
import { session } from "@/lib/access";
import { AdminPanel } from "@/components/console";
export const dynamic = "force-dynamic";
export default async function Admin() {
  if ((await session())?.kind !== "admin") redirect("/login?platform=1");
  return <AdminPanel />;
}

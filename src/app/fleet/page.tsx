import { requireWorkspace } from "@/lib/access";
import { trackingEnabled } from "@/lib/telegram";
import { redirect } from "next/navigation";
import { Fleet } from "./fleet";
export const dynamic = "force-dynamic";
export default async function FleetPage() {
  const me = await requireWorkspace();
  if (me?.plan === "Essential") redirect("/team");
  return (
    <Fleet
      signedIn={!!me}
      demo={!trackingEnabled()}
      company={me?.company}
      name={me?.name}
    />
  );
}

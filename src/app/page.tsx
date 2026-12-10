import { getSessionUserId } from "@/lib/auth";
import { findPublicUserById, getPortalBootstrap } from "@/lib/db";
import { PortalRoot } from "@/components/PortalRoot";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const userId = await getSessionUserId();
  const currentUser = userId ? await findPublicUserById(userId) : null;
  const initialData = currentUser
    ? await getPortalBootstrap(currentUser)
    : null;

  return <PortalRoot initialData={initialData} />;
}

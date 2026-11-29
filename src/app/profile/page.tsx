import { redirect } from "next/navigation";
import { ProfileClient } from "@/components/ProfileClient";
import { getSessionUser } from "@/lib/auth";
import { findUserById } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");
  const user = await findUserById(session.userId);
  if (!user) redirect("/login");
  return <ProfileClient user={user} />;
}

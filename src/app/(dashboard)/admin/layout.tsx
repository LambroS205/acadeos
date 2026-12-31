import { requireRole } from "@/lib/auth";

export default async function OrgAdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole(["ORG_ADMIN"], { currentPath: "/admin" });
  return <>{children}</>;
}
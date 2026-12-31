import { requireRole } from "@/lib/auth";

export default async function SuperAdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole(["SUPER_ADMIN"], { currentPath: "/super-admin" });
  return <>{children}</>;
}
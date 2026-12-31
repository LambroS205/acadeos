import { requireRole } from "@/lib/auth";

export default async function StaffPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole(["STAFF"], { currentPath: "/staff" });
  return <>{children}</>;
}
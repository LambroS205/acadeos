import { requireRole } from "@/lib/auth";

export default async function AdvisorPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole(["ADVISOR"], { currentPath: "/advisor" });
  return <>{children}</>;
}
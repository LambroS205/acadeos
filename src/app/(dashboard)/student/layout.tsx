import { requireRole } from "@/lib/auth";

export default async function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole(["STUDENT"], { currentPath: "/student" });
  return <>{children}</>;
}
import { requireUser } from "@/lib/auth";
import { TenantThemeProvider } from "@/components/shared/TenantThemeProvider";
import { DashboardShell } from "@/components/shared/DashboardShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireUser();

  return (
    <TenantThemeProvider organization={session.organization}>
      <DashboardShell
        user={{
          fullName: session.profile.fullName,
          userCode: session.profile.userCode,
          email: session.profile.email,
          role: session.profile.role,
        }}
      >
        {children}
      </DashboardShell>
    </TenantThemeProvider>
  );
}
import { requireRole } from "@/lib/auth";
import { OrgSettingsForm } from "@/components/admin/OrgSettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await requireRole(["ORG_ADMIN"], {
    currentPath: "/admin/settings",
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Thương hiệu White-Label & Quy chế đào tạo
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tùy biến giao diện, thể thức văn bản PDF và quy tắc nghiệp vụ riêng cho {session.organization.name}.
        </p>
      </div>
      <OrgSettingsForm org={session.organization} />
    </div>
  );
}
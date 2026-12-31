import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getRoleHomePath, getRoleLabel } from "@/lib/auth-constants";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

interface UnauthorizedPageProps {
  searchParams: Promise<{ from?: string }>;
}

export default async function UnauthorizedPage({
  searchParams,
}: UnauthorizedPageProps) {
  const [session, params] = await Promise.all([requireUser(), searchParams]);
  const homePath = getRoleHomePath(session.profile.role);
  const roleLabel = getRoleLabel(session.profile.role);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-12">
      <Card className="w-full border-red-200/80 shadow-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
            <ShieldAlert className="size-7" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
            Mã lỗi 403 · Phân quyền RBAC
          </p>
          <CardTitle className="text-xl">
            Bạn không có quyền truy cập khu vực này
          </CardTitle>
          <CardDescription>
            Hệ thống bảo vệ phân luồng vai trò của AcadeOS đã chặn truy cập chéo cổng
            {params.from ? ` tới đường dẫn "${params.from}"` : ""}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-lg border border-border bg-slate-50 px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">Vai trò hiện tại:</span>
            <StatusBadge kind="role" value={session.profile.role} />
            <span className="text-muted-foreground">·</span>
            <span className="font-medium text-foreground">
              {session.organization.branding.shortName}
            </span>
          </div>

          <div>
            <Button asChild size="lg">
              <Link href={homePath}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Quay về cổng {roleLabel}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
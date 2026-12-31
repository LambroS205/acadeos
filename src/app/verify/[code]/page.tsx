import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileCheck2,
  ShieldX,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateVi } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface VerifiedDocRow {
  document_code: string;
  organization_name: string;
  organization_slug: string;
  procedure_name: string;
  student_name: string;
  student_code: string;
  issued_at: string;
  is_revoked: boolean;
  revoked_reason: string | null;
}

async function fetchVerification(code: string): Promise<VerifiedDocRow | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc("verify_issued_document", {
    p_code: code,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return null;
  }
  return data[0] as VerifiedDocRow;
}

export default async function VerifyDocumentPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code).trim();
  const doc = cleanCode ? await fetchVerification(cleanCode) : null;

  const statusState: "VALID" | "REVOKED" | "NOT_FOUND" = !doc
    ? "NOT_FOUND"
    : doc.is_revoked
    ? "REVOKED"
    : "VALID";

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <Badge variant="brand" className="mb-2">
          Cổng xác thực văn bản điện tử · AcadeOS
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Kiểm tra tính hợp lệ văn bản PDF/QR
        </h1>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          Mã tra cứu: {cleanCode || "(Trống)"}
        </p>
      </div>

      {statusState === "VALID" && doc ? (
        <Card className="border-emerald-200 shadow-sm">
          <CardHeader className="border-b border-emerald-100 bg-emerald-50/70">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="size-6" aria-hidden="true" />
              </div>
              <div>
                <Badge variant="success">VĂN BẢN HỢP LỆ</Badge>
                <CardTitle className="mt-1 text-lg text-emerald-950">
                  {doc.procedure_name}
                </CardTitle>
                <CardDescription className="text-emerald-800">
                  Được cấp phát chính thức bởi {doc.organization_name}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-slate-50/70 p-3">
                <dt className="text-xs text-muted-foreground">Số hiệu văn bản</dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {doc.document_code}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-slate-50/70 p-3">
                <dt className="text-xs text-muted-foreground">Ngày cấp phát</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {formatDateVi(doc.issued_at)}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-slate-50/70 p-3">
                <dt className="text-xs text-muted-foreground">Sinh viên được cấp</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {doc.student_name}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-slate-50/70 p-3">
                <dt className="text-xs text-muted-foreground">Mã số sinh viên</dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {doc.student_code}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Building2 className="size-3.5" aria-hidden="true" />
                Đơn vị cấp phát: {doc.organization_name}
              </span>
              <Button asChild variant="outline" size="sm">
                <Link href={`/org/${doc.organization_slug}`}>
                  <FileCheck2 className="size-3.5" aria-hidden="true" />
                  Cổng đơn vị
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {statusState === "REVOKED" && doc ? (
        <Card className="border-amber-300 shadow-sm">
          <CardHeader className="border-b border-amber-100 bg-amber-50/70">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                <AlertTriangle className="size-6" aria-hidden="true" />
              </div>
              <div>
                <Badge variant="warning">VĂN BẢN ĐÃ BỊ THU HỒI</Badge>
                <CardTitle className="mt-1 text-lg text-amber-950">
                  {doc.procedure_name} ({doc.document_code})
                </CardTitle>
                <CardDescription className="text-amber-900">
                  Đơn vị cấp phát: {doc.organization_name}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-5 text-sm">
            <p className="font-medium text-amber-900">
              Văn bản này không còn giá trị sử dụng.
            </p>
            {doc.revoked_reason ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                Lý do thu hồi: {doc.revoked_reason}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {statusState === "NOT_FOUND" ? (
        <Card className="border-red-200 shadow-sm">
          <CardHeader className="border-b border-red-100 bg-red-50/70">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                <ShieldX className="size-6" aria-hidden="true" />
              </div>
              <div>
                <Badge variant="destructive">KHÔNG TỒN TẠI / KHÔNG HỢP LỆ</Badge>
                <CardTitle className="mt-1 text-lg text-red-950">
                  Không tìm thấy văn bản trên hệ thống
                </CardTitle>
                <CardDescription className="text-red-800">
                  Mã xác thực không khớp với bất kỳ văn bản điện tử nào đã phát hành qua AcadeOS.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-5 text-sm text-muted-foreground">
            Vui lòng kiểm tra lại mã QR trên bản in hoặc liên hệ bộ phận một cửa của nhà trường để đối chiếu.
          </CardContent>
        </Card>
      ) : null}

      <div className="mt-6 text-center">
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Về trang chủ AcadeOS
          </Link>
        </Button>
      </div>
    </main>
  );
}
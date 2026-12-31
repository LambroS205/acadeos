import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Building2,
  Lock,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { CompetencyRadarChart } from "@/components/charts/CompetencyRadarChart";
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

interface PublicPortfolioRow {
  organization_name: string;
  full_name: string;
  user_code: string;
  foundation_score: number;
  major_score: number;
  public_admin_score: number;
  digital_skill_score: number;
  research_score: number;
  overall_score: number;
  computed_at: string;
}

async function fetchPublicPortfolio(
  token: string
): Promise<PublicPortfolioRow | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc("get_public_portfolio", {
    p_token: token,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return null;
  }
  return data[0] as PublicPortfolioRow;
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const cleanToken = decodeURIComponent(token).trim();
  const portfolio = cleanToken ? await fetchPublicPortfolio(cleanToken) : null;

  if (!portfolio) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-12">
        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <Lock className="size-6" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl">
              Hồ sơ năng lực không khả dụng
            </CardTitle>
            <CardDescription>
              Liên kết Portfolio không tồn tại hoặc sinh viên đã tắt chế độ chia sẻ công khai.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/">
                <ArrowLeft className="size-4" />
                Về trang chủ AcadeOS
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const scores = {
    foundationScore: Number(portfolio.foundation_score),
    majorScore: Number(portfolio.major_score),
    publicAdminScore: Number(portfolio.public_admin_score),
    digitalSkillScore: Number(portfolio.digital_skill_score),
    researchScore: Number(portfolio.research_score),
    overallScore: Number(portfolio.overall_score),
  };

  return (
    <main className="mx-auto min-h-dvh max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Badge variant="brand" className="gap-1.5 px-3 py-1">
          <ShieldCheck className="size-3.5" />
          Hồ sơ Năng lực số xác thực · AcadeOS
        </Badge>
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Trang chủ
          </Link>
        </Button>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="border-b border-border bg-slate-50/70">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Building2 className="size-3.5" />
                {portfolio.organization_name}
              </p>
              <CardTitle className="text-2xl">{portfolio.full_name}</CardTitle>
              <CardDescription>
                MSSV: <span className="font-mono font-semibold">{portfolio.user_code}</span> · Cập nhật ngày{" "}
                {formatDateVi(portfolio.computed_at)}
              </CardDescription>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                Điểm tổng hợp
              </p>
              <p className="text-2xl font-bold text-blue-900">
                {scores.overallScore.toFixed(1)} / 100
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
            <Radar className="size-4 text-primary" />
            Biểu đồ năng lực số 5 trục (Thang 0 – 100)
          </div>
          <CompetencyRadarChart scores={scores} primaryColor="#1d4ed8" />
        </CardContent>
      </Card>
    </main>
  );
}
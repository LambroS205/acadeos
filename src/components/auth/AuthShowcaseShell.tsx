import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  Globe,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import type { OrganizationContext } from "@/lib/tenant";
import type { AuthenticatedSession } from "@/lib/auth";
import { getRoleHomePath, getRoleLabel } from "@/lib/auth-constants";
import { TenantThemeProvider } from "@/components/shared/TenantThemeProvider";
import { TenantLogo } from "@/components/shared/TenantLogo";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LoginForm } from "@/components/auth/LoginForm";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface TenantSwitcherItem {
  slug: string;
  name: string;
  shortName: string;
  primaryColor: string;
}

export interface AuthShowcaseShellProps {
  organization: OrganizationContext;
  availableOrgs: TenantSwitcherItem[];
  isTenantScoped: boolean;
  nextPath?: string;
  existingSession?: AuthenticatedSession | null;
}

export function AuthShowcaseShell({
  organization,
  availableOrgs,
  isTenantScoped,
  nextPath,
  existingSession,
}: AuthShowcaseShellProps) {
  const { branding, settings } = organization;

  const sameOrgSession =
    existingSession &&
    (existingSession.organization.slug === organization.slug ||
      existingSession.profile.role === "SUPER_ADMIN");

  return (
    <TenantThemeProvider organization={organization} className="min-h-dvh bg-background">
      <div className="grid min-h-dvh lg:grid-cols-12">
        {/* Left White-Label Brand Panel */}
        <section
          aria-label="Thông tin đơn vị đào tạo"
          className="relative flex flex-col justify-between overflow-hidden bg-[color:var(--brand-secondary)] px-6 py-8 text-[color:var(--brand-secondary-foreground)] sm:px-10 lg:col-span-5 lg:py-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full opacity-25 blur-3xl"
            style={{ backgroundColor: branding.primaryColor }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full opacity-20 blur-3xl"
            style={{ backgroundColor: branding.primaryColor }}
          />

          <div className="relative z-10 space-y-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 transition-colors hover:text-white"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Trang giới thiệu AcadeOS
            </Link>

            <div className="flex items-start gap-4">
              <TenantLogo
                logoUrl={branding.logoUrl}
                shortName={branding.shortName}
                institutionName={branding.institutionName}
                size="lg"
                className="border-white/20 bg-white/95"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                  {branding.governingBody}
                </p>
                <h1 className="text-lg font-bold leading-snug tracking-tight text-white sm:text-xl">
                  {branding.institutionName}
                </h1>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-[color:var(--brand-primary-foreground)]"
                    style={{ backgroundColor: branding.primaryColor }}
                  >
                    <Building2 className="size-3" aria-hidden="true" />
                    {branding.shortName}
                  </span>
                  <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs text-white/85">
                    /{organization.slug}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/5 p-4 backdrop-blur-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/70">
                Cấu hình đơn vị (White-Label JSONB)
              </p>
              <dl className="mt-3 space-y-2 text-xs text-white/85">
                <div className="flex items-center gap-2">
                  <Clock className="size-3.5 shrink-0 text-white/70" aria-hidden="true" />
                  <dt className="sr-only">SLA mặc định</dt>
                  <dd>SLA hành chính mặc định: {settings.defaultSlaHours} giờ</dd>
                </div>
                {branding.address ? (
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-white/70" aria-hidden="true" />
                    <dt className="sr-only">Địa chỉ</dt>
                    <dd>{branding.address}</dd>
                  </div>
                ) : null}
                {branding.website ? (
                  <div className="flex items-center gap-2">
                    <Globe className="size-3.5 shrink-0 text-white/70" aria-hidden="true" />
                    <dt className="sr-only">Trang web</dt>
                    <dd className="truncate">{branding.website}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>

          {/* Multi-tenant quick switcher for demo / onboarding */}
          {availableOrgs.length > 1 ? (
            <div className="relative z-10 mt-8 border-t border-white/15 pt-5">
              <p className="mb-2.5 text-xs font-medium text-white/75">
                Chuyển nhanh cổng tổ chức (Multi-Tenant):
              </p>
              <div className="flex flex-wrap gap-2">
                {availableOrgs.map((item) => {
                  const isCurrent = item.slug === organization.slug;
                  return (
                    <Link
                      key={item.slug}
                      href={`/org/${item.slug}`}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        isCurrent
                          ? "border-white bg-white text-slate-900 shadow-xs"
                          : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: item.primaryColor }}
                      />
                      {item.shortName}
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>

        {/* Right Sign-In Form Panel */}
        <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-2 text-center lg:text-left">
              <Badge variant="brand" className="gap-1.5">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {isTenantScoped
                  ? `Cổng xác thực riêng · ${branding.shortName}`
                  : "Xác thực tập trung AcadeOS"}
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Đăng nhập tài khoản
              </h2>
              <p className="text-sm text-muted-foreground">
                {isTenantScoped
                  ? `Sử dụng tài khoản thuộc ${organization.name} để truy cập cổng chức năng tương ứng.`
                  : "Đăng nhập bằng email được cấp để truy cập cổng Sinh viên, Cố vấn, Chuyên viên hoặc Quản trị."}
              </p>
            </div>

            {existingSession ? (
              <Alert variant="brand">
                <ShieldCheck aria-hidden="true" />
                <AlertTitle>
                  Bạn đang đăng nhập với tài khoản {existingSession.profile.fullName}
                </AlertTitle>
                <AlertDescription className="mt-2 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <StatusBadge kind="role" value={existingSession.profile.role} />
                    <span className="text-muted-foreground">
                      Tổ chức: {existingSession.organization.branding.shortName}
                    </span>
                  </div>
                  {sameOrgSession ? (
                    <Button asChild size="sm">
                      <Link href={getRoleHomePath(existingSession.profile.role)}>
                        Tiếp tục vào cổng {getRoleLabel(existingSession.profile.role)}
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Tài khoản hiện tại thuộc tổ chức khác ({existingSession.organization.name}). Bạn có thể đăng nhập bằng tài khoản của {organization.name} bên dưới để chuyển phiên.
                    </p>
                  )}
                </AlertDescription>
              </Alert>
            ) : null}

            <Card className="border-border/80 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Thông tin đăng nhập</CardTitle>
                <CardDescription>
                  Xác thực an toàn qua Supabase Auth kết hợp cô lập dữ liệu RLS.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LoginForm
                  orgSlug={isTenantScoped ? organization.slug : undefined}
                  orgName={isTenantScoped ? branding.shortName : undefined}
                  nextPath={nextPath}
                />
              </CardContent>
            </Card>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{branding.pdfFooterText}</span>
              {isTenantScoped ? (
                <Link href="/login" className="font-medium text-primary hover:underline">
                  Đăng nhập chung
                </Link>
              ) : null}
            </div>
          </div>
        </main>
      </div>
    </TenantThemeProvider>
  );
}
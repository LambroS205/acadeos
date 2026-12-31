"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ClipboardList,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Radar,
  Settings,
  Shield,
  Users,
  X,
} from "lucide-react";
import type { UserRole } from "@prisma/client";
import { signOutAction } from "@/actions/auth";
import { useTenant } from "@/components/shared/TenantThemeProvider";
import { TenantLogo } from "@/components/shared/TenantLogo";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PORTAL_CONFIGS, type NavIconKey } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  "file-check": FileCheck2,
  "graduation-cap": GraduationCap,
  award: Award,
  radar: Radar,
  briefcase: Briefcase,
  "alert-triangle": AlertTriangle,
  users: Users,
  building: Building2,
  settings: Settings,
  "book-open": BookOpen,
  calendar: Calendar,
  "clipboard-list": ClipboardList,
  shield: Shield,
};

export interface AppSidebarProps {
  role: UserRole;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function AppSidebar({
  role,
  mobileOpen,
  onMobileClose,
}: AppSidebarProps) {
  const pathname = usePathname();
  const org = useTenant();
  const portal = PORTAL_CONFIGS[role];

  React.useEffect(() => {
    onMobileClose();
  }, [pathname, onMobileClose]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-card">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4">
        <Link
          href={portal.basePath}
          className="flex min-w-0 items-center gap-3 focus-visible:rounded-md"
        >
          <TenantLogo
            logoUrl={org.branding.logoUrl}
            shortName={org.branding.shortName}
            institutionName={org.branding.institutionName}
            size="sm"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-foreground">
              {org.branding.shortName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {org.name}
            </p>
          </div>
        </Link>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onMobileClose}
          aria-label="Đóng thanh điều hướng"
          className="lg:hidden"
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {/* Role summary pill */}
      <div className="border-b border-border bg-slate-50/70 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Cổng làm việc
          </span>
          <StatusBadge kind="role" value={role} />
        </div>
      </div>

      {/* Navigation tree */}
      <nav
        aria-label="Điều hướng chính"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <ul className="space-y-1">
          {portal.items.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive =
              item.href === portal.basePath
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            if (!item.available) {
              return (
                <li key={item.href}>
                  <div
                    aria-disabled="true"
                    title={`${item.description} (Dự kiến triển khai ${item.phaseTag ?? "giai đoạn tiếp theo"})`}
                    className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground/75"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="size-4 shrink-0 opacity-60" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.phaseTag ? (
                      <Badge
                        variant="outline"
                        className="shrink-0 px-1.5 py-0 text-[10px] font-medium text-muted-foreground"
                      >
                        {item.phaseTag}
                      </Badge>
                    ) : null}
                  </div>
                </li>
              );
            }

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-[color:var(--brand-primary-soft)] font-semibold text-[color:var(--brand-primary)] ring-1 ring-[color:var(--brand-primary-border)]"
                      : "font-medium text-slate-700 hover:bg-secondary hover:text-foreground"
                  )}
                >
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-[color:var(--brand-primary)]"
                    />
                  ) : null}
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer actions */}
      <div className="space-y-2 border-t border-border p-3">
        <Link
          href={`/org/${org.slug}`}
          className="flex items-center justify-between rounded-lg border border-border bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-secondary"
        >
          <span className="truncate">Cổng thương hiệu /{org.slug}</span>
          <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>

        <form action={signOutAction}>
          <input type="hidden" name="orgSlug" value={org.slug} />
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="w-full justify-start text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Đăng xuất
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-border lg:block">
        <div className="sticky top-0 h-dvh">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu điều hướng">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col shadow-xl">
            {sidebarContent}
          </div>
        </div>
      ) : null}
    </>
  );
}
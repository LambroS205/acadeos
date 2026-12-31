"use client";

import * as React from "react";
import { LogOut, Menu } from "lucide-react";
import type { UserRole } from "@prisma/client";
import { signOutAction } from "@/actions/auth";
import { useTenant } from "@/components/shared/TenantThemeProvider";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Avatar, getInitials } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PORTAL_CONFIGS } from "@/lib/navigation";

export interface AppHeaderProps {
  user: {
    fullName: string;
    userCode: string;
    email: string;
    role: UserRole;
  };
  onOpenMobileMenu: () => void;
}

export function AppHeader({ user, onOpenMobileMenu }: AppHeaderProps) {
  const org = useTenant();
  const portal = PORTAL_CONFIGS[user.role];

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onOpenMobileMenu}
            aria-label="Mở thanh điều hướng"
            className="lg:hidden"
          >
            <Menu className="size-4" aria-hidden="true" />
          </Button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 shrink-0 rounded-full bg-[color:var(--brand-primary)]"
              />
              <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
                {portal.portalTitle}
              </h1>
            </div>
            <p className="hidden truncate text-xs text-muted-foreground sm:block">
              {org.branding.institutionName}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold leading-tight text-foreground">
              {user.fullName}
            </p>
            <p className="text-xs text-muted-foreground">
              {user.userCode} · {org.branding.shortName}
            </p>
          </div>

          <Avatar aria-hidden="true">{getInitials(user.fullName)}</Avatar>

          <div className="hidden md:block">
            <StatusBadge kind="role" value={user.role} />
          </div>

          <form action={signOutAction} className="hidden sm:block">
            <input type="hidden" name="orgSlug" value={org.slug} />
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              aria-label="Đăng xuất"
              title="Đăng xuất"
              className="text-muted-foreground hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
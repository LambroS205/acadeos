"use client";

import * as React from "react";
import type { UserRole } from "@prisma/client";
import { AppHeader } from "@/components/shared/AppHeader";
import { AppSidebar } from "@/components/shared/AppSidebar";

export interface DashboardShellProps {
  user: {
    fullName: string;
    userCode: string;
    email: string;
    role: UserRole;
  };
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleClose = React.useCallback(() => {
    setMobileOpen(false);
  }, []);

  const handleOpen = React.useCallback(() => {
    setMobileOpen(true);
  }, []);

  return (
    <div className="flex min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Bỏ qua đến nội dung chính
      </a>

      <AppSidebar
        role={user.role}
        mobileOpen={mobileOpen}
        onMobileClose={handleClose}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader user={user} onOpenMobileMenu={handleOpen} />
        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
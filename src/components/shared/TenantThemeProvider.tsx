"use client";

import * as React from "react";
import type { OrganizationContext } from "@/lib/tenant";
import { buildTenantCssVariables } from "@/lib/theme";

const TenantContext = React.createContext<OrganizationContext | null>(null);

export interface TenantThemeProviderProps {
  organization: OrganizationContext;
  children: React.ReactNode;
  className?: string;
}

export function TenantThemeProvider({
  organization,
  children,
  className,
}: TenantThemeProviderProps) {
  const cssVars = React.useMemo(
    () => buildTenantCssVariables(organization.branding),
    [organization.branding]
  );

  React.useEffect(() => {
    const root = document.documentElement;
    const entries = Object.entries(cssVars);
    for (const [key, value] of entries) {
      root.style.setProperty(key, value);
    }
    return () => {
      for (const [key] of entries) {
        root.style.removeProperty(key);
      }
    };
  }, [cssVars]);

  return (
    <TenantContext.Provider value={organization}>
      <div
        data-tenant-slug={organization.slug}
        style={cssVars as React.CSSProperties}
        className={className}
      >
        {children}
      </div>
    </TenantContext.Provider>
  );
}

export function useTenant(): OrganizationContext {
  const ctx = React.useContext(TenantContext);
  if (!ctx) {
    throw new Error("useTenant() phải được dùng bên trong <TenantThemeProvider>.");
  }
  return ctx;
}
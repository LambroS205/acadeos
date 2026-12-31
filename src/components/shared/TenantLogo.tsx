"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TenantLogoProps {
  logoUrl?: string;
  shortName: string;
  institutionName?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TenantLogoProps["size"]>, string> = {
  sm: "size-9 text-xs rounded-lg",
  md: "size-11 text-sm rounded-xl",
  lg: "size-14 text-base rounded-2xl",
};

export function TenantLogo({
  logoUrl,
  shortName,
  institutionName,
  size = "md",
  className,
}: TenantLogoProps) {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const monogram = shortName
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase() || "AO";

  if (logoUrl && !imgFailed) {
    return (
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden border border-border bg-white p-1 shadow-xs",
          SIZE_CLASSES[size],
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={institutionName ? `Logo ${institutionName}` : `Logo ${shortName}`}
          className="h-full w-full object-contain"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`Biểu tượng ${shortName}`}
      className={cn(
        "flex shrink-0 items-center justify-center bg-[color:var(--brand-primary)] font-bold tracking-tight text-[color:var(--brand-primary-foreground)] shadow-xs",
        SIZE_CLASSES[size],
        className
      )}
    >
      {monogram}
    </div>
  );
}
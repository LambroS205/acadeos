import type { OrganizationBranding } from "@/lib/tenant";

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function sanitizeHexColor(
  value: string | undefined,
  fallback: string
): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return fallback;
  if (trimmed.length === 4) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return trimmed.toLowerCase();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Blend a hex color with white (`weight` in [0, 1] is the white proportion).
 */
export function tintHex(hex: string, whiteWeight: number): string {
  const { r, g, b } = hexToRgb(hex);
  const w = Math.max(0, Math.min(1, whiteWeight));
  return rgbToHex(
    r + (255 - r) * w,
    g + (255 - g) * w,
    b + (255 - b) * w
  );
}

/**
 * Choose high-contrast foreground color (#ffffff or #0f172a) using WCAG relative luminance.
 */
export function getContrastForeground(hex: string): "#ffffff" | "#0f172a" {
  const { r, g, b } = hexToRgb(hex);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  return luminance > 0.45 ? "#0f172a" : "#ffffff";
}

export type TenantCssVariables = Record<`--${string}`, string>;

export function buildTenantCssVariables(
  branding: Pick<OrganizationBranding, "primaryColor" | "secondaryColor">
): TenantCssVariables {
  const primary = sanitizeHexColor(branding.primaryColor, "#1d4ed8");
  const secondary = sanitizeHexColor(branding.secondaryColor, "#0f172a");
  const primaryFg = getContrastForeground(primary);
  const secondaryFg = getContrastForeground(secondary);
  const primarySoft = tintHex(primary, 0.9);
  const primaryBorder = tintHex(primary, 0.72);

  return {
    "--brand-primary": primary,
    "--brand-primary-foreground": primaryFg,
    "--brand-primary-soft": primarySoft,
    "--brand-primary-border": primaryBorder,
    "--brand-secondary": secondary,
    "--brand-secondary-foreground": secondaryFg,
    "--primary": primary,
    "--primary-foreground": primaryFg,
    "--accent": primarySoft,
    "--accent-foreground": primary,
    "--ring": primary,
  };
}
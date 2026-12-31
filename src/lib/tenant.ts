import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const OrganizationBrandingSchema = z.object({
  primaryColor: z.string().default("#1d4ed8"),
  secondaryColor: z.string().default("#0f172a"),
  logoUrl: z.string().optional(),
  governingBody: z.string().default("CƠ QUAN CHỦ QUẢN"),
  institutionName: z.string().default("CƠ SỞ GIÁO DỤC ĐẠI HỌC"),
  shortName: z.string().default("ACADEOS"),
  pdfFooterText: z
    .string()
    .default("Văn bản điện tử xác thực qua hệ sinh thái AcadeOS"),
  address: z.string().optional(),
  website: z.string().optional(),
});

export const OrganizationSettingsSchema = z.object({
  defaultSlaHours: z.number().int().positive().default(48),
  maxUploadMb: z.number().int().min(1).max(20).default(5),
  competencyWeights: z
    .object({
      FOUNDATION: z.number().positive().default(1.0),
      MAJOR: z.number().positive().default(1.0),
      PUBLIC_ADMIN: z.number().positive().default(1.0),
      DIGITAL_SKILL: z.number().positive().default(1.0),
      RESEARCH_INTEGRATION: z.number().positive().default(1.0),
    })
    .default({}),
  researchPoints: z
    .object({
      PAPER_OR_PROJECT: z.number().nonnegative().default(25),
      AWARD: z.number().nonnegative().default(20),
      CERTIFICATE: z.number().nonnegative().default(15),
      INTERNSHIP: z.number().nonnegative().default(20),
    })
    .default({}),
  earlyWarning: z
    .object({
      lowGpaDrop: z.number().positive().default(0.3),
      mediumGpaDrop: z.number().positive().default(0.6),
      criticalCumulativeGpa4: z.number().positive().default(2.0),
      lowAbsencePct: z.number().positive().default(10),
      mediumAbsencePct: z.number().positive().default(15),
      criticalAbsencePct: z.number().positive().default(20),
      mediumFailedCredits: z.number().int().positive().default(6),
      criticalFailedCredits: z.number().int().positive().default(12),
    })
    .default({}),
});

export type OrganizationBranding = z.infer<typeof OrganizationBrandingSchema>;
export type OrganizationSettings = z.infer<typeof OrganizationSettingsSchema>;

export interface OrganizationContext {
  id: string;
  slug: string;
  name: string;
  branding: OrganizationBranding;
  settings: OrganizationSettings;
}

export function parseOrganizationContext(org: {
  id: string;
  slug: string;
  name: string;
  branding: unknown;
  settings: unknown;
}): OrganizationContext {
  return {
    id: org.id,
    slug: org.slug,
    name: org.name,
    branding: OrganizationBrandingSchema.parse(org.branding ?? {}),
    settings: OrganizationSettingsSchema.parse(org.settings ?? {}),
  };
}

export async function resolveOrganizationBySlug(
  slug: string
): Promise<OrganizationContext | null> {
  const org = await prisma.organization.findFirst({
    where: { slug, isActive: true },
  });
  return org ? parseOrganizationContext(org) : null;
}

export async function resolveOrganizationByHost(
  host: string
): Promise<OrganizationContext | null> {
  const cleanHost = host.split(":")[0].toLowerCase();
  const org = await prisma.organization.findFirst({
    where: { customDomain: cleanHost, isActive: true },
  });
  if (org) return parseOrganizationContext(org);

  const defaultSlug = process.env.NEXT_PUBLIC_DEFAULT_ORG_SLUG ?? "apag";
  return resolveOrganizationBySlug(defaultSlug);
}

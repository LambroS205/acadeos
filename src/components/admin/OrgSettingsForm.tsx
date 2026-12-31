"use client";

import * as React from "react";
import { Loader2, Palette, Save, SlidersHorizontal } from "lucide-react";
import {
  updateOrganizationSettingsAction,
  type AdminActionResult,
} from "@/actions/admin";
import type { OrganizationContext } from "@/lib/tenant";
import { ActionFeedback } from "@/components/admin/ActionFeedback";
import { TenantLogo } from "@/components/shared/TenantLogo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const INITIAL: AdminActionResult = {};

export function OrgSettingsForm({ org }: { org: OrganizationContext }) {
  const [state, action, isPending] = React.useActionState(
    updateOrganizationSettingsAction,
    INITIAL
  );

  const [primaryColor, setPrimaryColor] = React.useState(org.branding.primaryColor);
  const [secondaryColor, setSecondaryColor] = React.useState(org.branding.secondaryColor);
  const [shortName, setShortName] = React.useState(org.branding.shortName);
  const [institutionName, setInstitutionName] = React.useState(org.branding.institutionName);
  const [governingBody, setGoverningBody] = React.useState(org.branding.governingBody);
  const [logoUrl, setLogoUrl] = React.useState(org.branding.logoUrl ?? "");

  const { settings } = org;

  return (
    <form action={action} className="space-y-6">
      <ActionFeedback state={state} />

      {/* Live White-Label Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="size-4 text-primary" aria-hidden="true" />
            Xem trước nhận diện White-Label & Tiêu đề văn bản PDF
          </CardTitle>
          <CardDescription>
            Thay đổi màu sắc, tên viết tắt hoặc quốc hiệu để xem trước trực tiếp trước khi lưu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl p-5 text-white shadow-xs"
            style={{ backgroundColor: secondaryColor }}
          >
            <div className="flex items-center gap-4">
              <TenantLogo
                logoUrl={logoUrl || undefined}
                shortName={shortName}
                institutionName={institutionName}
                size="md"
                className="border-white/25 bg-white"
              />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                  {governingBody}
                </p>
                <p className="text-base font-bold text-white">{institutionName}</p>
              </div>
            </div>
            <span
              className="rounded-full px-3 py-1 text-xs font-semibold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              {shortName} · /{org.slug}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Branding JSONB */}
      <Card>
        <CardHeader>
          <CardTitle>Nhận diện thương hiệu & Thể thức PDF (branding)</CardTitle>
          <CardDescription>
            Áp dụng đồng bộ cho giao diện cổng tổ chức, Sidebar và mẫu văn bản PDF gắn mã QR.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="set-name">Tên tổ chức hiển thị *</Label>
            <Input id="set-name" name="name" defaultValue={org.name} required />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-short">Tên viết tắt *</Label>
            <Input
              id="set-short"
              name="shortName"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-logo">Đường dẫn Logo (URL hoặc /logos/...)</Label>
            <Input
              id="set-logo"
              name="logoUrl"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="/logos/apag-logo.png"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-gov">Cơ quan chủ quản (dòng 1 tiêu đề PDF) *</Label>
            <Input
              id="set-gov"
              name="governingBody"
              value={governingBody}
              onChange={(e) => setGoverningBody(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-inst">Tên đơn vị in hoa (dòng 2 tiêu đề PDF) *</Label>
            <Input
              id="set-inst"
              name="institutionName"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-primary">Màu chủ đạo (HEX) *</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Chọn màu chủ đạo"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-10 w-12 cursor-pointer rounded border border-input bg-card p-1"
              />
              <Input
                id="set-primary"
                name="primaryColor"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="font-mono"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-secondary">Màu phụ / nền tối (HEX) *</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Chọn màu phụ"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="h-10 w-12 cursor-pointer rounded border border-input bg-card p-1"
              />
              <Input
                id="set-secondary"
                name="secondaryColor"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="font-mono"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="set-footer">Chân trang văn bản PDF *</Label>
            <Input
              id="set-footer"
              name="pdfFooterText"
              defaultValue={org.branding.pdfFooterText}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-address">Địa chỉ trụ sở</Label>
            <Input
              id="set-address"
              name="address"
              defaultValue={org.branding.address ?? ""}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-website">Trang thông tin điện tử</Label>
            <Input
              id="set-website"
              name="website"
              defaultValue={org.branding.website ?? ""}
            />
          </div>
        </CardContent>
      </Card>

      {/* Settings JSONB: SLA, Competency Weights, Early Warning */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
            Quy chế SLA, Trọng số 5 trục năng lực & Ngưỡng cảnh báo sớm (settings)
          </CardTitle>
          <CardDescription>
            Các tham số này được dùng trực tiếp bởi bộ tính Biểu đồ năng lực số và Cảnh báo sớm học vụ.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="set-sla">Thời hạn SLA mặc định (giờ)</Label>
              <Input
                id="set-sla"
                name="defaultSlaHours"
                type="number"
                min={4}
                max={720}
                defaultValue={settings.defaultSlaHours}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-upload">Dung lượng tệp minh chứng tối đa (MB)</Label>
              <Input
                id="set-upload"
                name="maxUploadMb"
                type="number"
                min={1}
                max={20}
                defaultValue={settings.maxUploadMb}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Trọng số 5 trục Biểu đồ năng lực số
            </p>
            <div className="grid gap-3 sm:grid-cols-5">
              <div className="space-y-1">
                <Label htmlFor="w-found" className="text-xs">Nền tảng</Label>
                <Input id="w-found" name="weightFoundation" type="number" step="0.1" min="0.1" max="5" defaultValue={settings.competencyWeights.FOUNDATION} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="w-major" className="text-xs">Chuyên ngành</Label>
                <Input id="w-major" name="weightMajor" type="number" step="0.1" min="0.1" max="5" defaultValue={settings.competencyWeights.MAJOR} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="w-pa" className="text-xs">Hành chính công</Label>
                <Input id="w-pa" name="weightPublicAdmin" type="number" step="0.1" min="0.1" max="5" defaultValue={settings.competencyWeights.PUBLIC_ADMIN} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="w-dig" className="text-xs">Kỹ năng số</Label>
                <Input id="w-dig" name="weightDigitalSkill" type="number" step="0.1" min="0.1" max="5" defaultValue={settings.competencyWeights.DIGITAL_SKILL} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="w-res" className="text-xs">NCKH & Hội nhập</Label>
                <Input id="w-res" name="weightResearch" type="number" step="0.1" min="0.1" max="5" defaultValue={settings.competencyWeights.RESEARCH_INTEGRATION} required />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Ngưỡng Cảnh báo sớm học vụ (3 mức độ)
            </p>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="ew-lgpa" className="text-xs">Giảm GPA (Thấp)</Label>
                <Input id="ew-lgpa" name="lowGpaDrop" type="number" step="0.1" defaultValue={settings.earlyWarning.lowGpaDrop} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ew-mgpa" className="text-xs">Giảm GPA (TB)</Label>
                <Input id="ew-mgpa" name="mediumGpaDrop" type="number" step="0.1" defaultValue={settings.earlyWarning.mediumGpaDrop} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ew-cgpa" className="text-xs">GPA tích lũy nguy cấp</Label>
                <Input id="ew-cgpa" name="criticalCumulativeGpa4" type="number" step="0.1" defaultValue={settings.earlyWarning.criticalCumulativeGpa4} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ew-labs" className="text-xs">Vắng học % (Thấp)</Label>
                <Input id="ew-labs" name="lowAbsencePct" type="number" defaultValue={settings.earlyWarning.lowAbsencePct} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ew-mabs" className="text-xs">Vắng học % (TB)</Label>
                <Input id="ew-mabs" name="mediumAbsencePct" type="number" defaultValue={settings.earlyWarning.mediumAbsencePct} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ew-cabs" className="text-xs">Vắng học % (Nguy cấp)</Label>
                <Input id="ew-cabs" name="criticalAbsencePct" type="number" defaultValue={settings.earlyWarning.criticalAbsencePct} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ew-mfc" className="text-xs">Nợ tín chỉ (TB)</Label>
                <Input id="ew-mfc" name="mediumFailedCredits" type="number" defaultValue={settings.earlyWarning.mediumFailedCredits} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ew-cfc" className="text-xs">Nợ tín chỉ (Nguy cấp)</Label>
                <Input id="ew-cfc" name="criticalFailedCredits" type="number" defaultValue={settings.earlyWarning.criticalFailedCredits} required />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Đang lưu cấu hình...
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  Lưu cấu hình thương hiệu & quy chế
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
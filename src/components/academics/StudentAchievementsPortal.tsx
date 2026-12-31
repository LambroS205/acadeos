"use client";

import * as React from "react";
import type { AchievementType } from "@prisma/client";
import { Award, CheckCircle2, Clock, Loader2, Upload } from "lucide-react";
import {
  submitAchievementAction,
  type AcademicActionResult,
} from "@/actions/academics";
import { ACHIEVEMENT_TYPE_LABELS, ACHIEVEMENT_TYPES } from "@/lib/academics";
import { validateEvidenceFileMeta } from "@/lib/one-stop";
import { ActionFeedback } from "@/components/admin/ActionFeedback";
import { Badge } from "@/components/ui/badge";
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
import { Select } from "@/components/ui/select";
import { formatDateVi } from "@/lib/utils";

export interface StudentAchievementRow {
  id: string;
  type: AchievementType;
  title: string;
  level: string | null;
  bonusPoints: number;
  isVerified: boolean;
  achievedAt: string | null;
  evidenceUrl: string | null;
}

const INITIAL: AcademicActionResult = {};

export function StudentAchievementsPortal({
  achievements,
  maxUploadMb,
}: {
  achievements: StudentAchievementRow[];
  maxUploadMb: number;
}) {
  const [state, action, isPending] = React.useActionState(
    submitAchievementAction,
    INITIAL
  );
  const [evidencePath, setEvidencePath] = React.useState("");
  const [evidenceName, setEvidenceName] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [uploadErr, setUploadErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.ok) {
      setEvidencePath("");
      setEvidenceName("");
    }
  }, [state]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadErr(null);

    const check = validateEvidenceFileMeta({
      size: file.size,
      type: file.type,
      name: file.name,
      maxMb: maxUploadMb,
    });
    if (!check.ok) {
      setUploadErr(check.error);
      e.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/uploads/evidence", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setUploadErr(json.error ?? "Không thể tải minh chứng.");
      } else if (json.attachment?.path) {
        setEvidencePath(json.attachment.path);
        setEvidenceName(json.attachment.name);
      }
    } catch {
      setUploadErr("Lỗi kết nối khi tải minh chứng.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="size-4 text-primary" aria-hidden="true" />
            Đăng ký NCKH, Chứng chỉ & Thực tập
          </CardTitle>
          <CardDescription>
            Thành tích sau khi được Cố vấn / Chuyên viên xác minh sẽ cộng điểm vào trục NCKH & Hội nhập trên Biểu đồ năng lực số.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={action} className="space-y-4">
            <ActionFeedback state={state} />
            <input type="hidden" name="evidenceUrl" value={evidencePath} />

            <div className="space-y-1.5">
              <Label htmlFor="ach-type">Loại thành tích *</Label>
              <Select id="ach-type" name="type" defaultValue="PAPER_OR_PROJECT">
                {ACHIEVEMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {ACHIEVEMENT_TYPE_LABELS[t]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ach-title">Tên đề tài / Chứng chỉ / Giải thưởng *</Label>
              <Input
                id="ach-title"
                name="title"
                placeholder="VD: Đề tài NCKH Sinh viên cấp Học viện 2026 hoặc IELTS 7.0"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ach-level">Cấp độ / Xếp loại</Label>
                <Input id="ach-level" name="level" placeholder="VD: Cấp Trường / Giải Nhì" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ach-date">Ngày đạt được</Label>
                <Input id="ach-date" name="achievedAt" type="date" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ach-file" className="flex items-center gap-1.5">
                <Upload className="size-3.5 text-primary" />
                Tệp minh chứng (PDF/PNG/JPG ≤ {maxUploadMb}MB)
              </Label>
              <Input
                id="ach-file"
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                disabled={uploading}
                onChange={handleUpload}
              />
              {evidenceName ? (
                <p className="text-xs font-medium text-emerald-700">
                  Đã tải lên: {evidenceName}
                </p>
              ) : null}
              {uploadErr ? (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {uploadErr}
                </p>
              ) : null}
            </div>

            <Button type="submit" disabled={isPending || uploading}>
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <Award className="size-4" />}
              Gửi duyệt thành tích
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Hồ sơ NCKH & Thành tích ({achievements.length})</CardTitle>
          <CardDescription>
            Theo dõi trạng thái xác minh và điểm cộng tích lũy.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {achievements.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Bạn chưa đăng ký thành tích NCKH, chứng chỉ hoặc thực tập nào.
            </p>
          ) : (
            achievements.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-slate-50/60 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{ACHIEVEMENT_TYPE_LABELS[a.type]}</Badge>
                    {a.isVerified ? (
                      <Badge variant="success">
                        <CheckCircle2 className="size-3" /> Đã xác minh (+{a.bonusPoints} điểm)
                      </Badge>
                    ) : (
                      <Badge variant="warning">
                        <Clock className="size-3" /> Chờ xác minh
                      </Badge>
                    )}
                  </div>
                  <p className="font-semibold text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.level ? `Cấp độ: ${a.level} · ` : ""}
                    {a.achievedAt ? `Ngày đạt: ${formatDateVi(a.achievedAt)}` : "Chưa ghi ngày"}
                  </p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
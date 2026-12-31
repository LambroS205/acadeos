"use client";

import * as React from "react";
import type { AchievementType } from "@prisma/client";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import {
  verifyAchievementAction,
  type AcademicActionResult,
} from "@/actions/academics";
import { ACHIEVEMENT_TYPE_LABELS } from "@/lib/academics";
import { ActionFeedback } from "@/components/admin/ActionFeedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDateVi } from "@/lib/utils";

export interface ReviewerAchievementRow {
  id: string;
  studentName: string;
  studentCode: string;
  type: AchievementType;
  title: string;
  level: string | null;
  bonusPoints: number;
  isVerified: boolean;
  achievedAt: string | null;
}

const INITIAL: AcademicActionResult = {};

export function ReviewerAchievementsPortal({
  achievements,
}: {
  achievements: ReviewerAchievementRow[];
}) {
  const [state, action, isPending] = React.useActionState(
    verifyAchievementAction,
    INITIAL
  );

  return (
    <div className="space-y-4">
      <ActionFeedback state={state} />

      {achievements.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Chưa có hồ sơ NCKH hoặc chứng chỉ nào từ sinh viên trong tổ chức.
          </CardContent>
        </Card>
      ) : (
        achievements.map((a) => (
          <Card key={a.id}>
            <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{ACHIEVEMENT_TYPE_LABELS[a.type]}</Badge>
                  {a.isVerified ? (
                    <Badge variant="success">
                      <CheckCircle2 className="size-3" /> Đã xác minh (+{a.bonusPoints}đ)
                    </Badge>
                  ) : (
                    <Badge variant="warning">
                      <Clock className="size-3" /> Chờ xác minh
                    </Badge>
                  )}
                </div>
                <p className="font-semibold text-foreground">{a.title}</p>
                <p className="text-xs text-muted-foreground">
                  Sinh viên: <strong>{a.studentName}</strong> ({a.studentCode})
                  {a.level ? ` · ${a.level}` : ""}
                  {a.achievedAt ? ` · ${formatDateVi(a.achievedAt)}` : ""}
                </p>
              </div>

              <form action={action} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="achievementId" value={a.id} />
                <Input
                  name="bonusPoints"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  defaultValue={a.bonusPoints}
                  aria-label="Điểm thưởng"
                  className="w-24"
                />
                {!a.isVerified ? (
                  <Button type="submit" name="isVerified" value="true" size="sm" disabled={isPending}>
                    {isPending ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
                    Xác minh
                  </Button>
                ) : (
                  <Button type="submit" name="isVerified" value="false" variant="outline" size="sm" disabled={isPending}>
                    <XCircle className="size-3.5" />
                    Hủy duyệt
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
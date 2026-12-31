"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  RefreshCw,
} from "lucide-react";
import {
  recomputeMyCompetencyAction,
  togglePortfolioSharingAction,
  type CompetencyActionResult,
} from "@/actions/competency";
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

export function PortfolioShareCard({
  initialToken,
  initialPublic,
}: {
  initialToken: string | null;
  initialPublic: boolean;
}) {
  const [token, setToken] = React.useState<string | null>(initialToken);
  const [isPublic, setIsPublic] = React.useState(initialPublic);
  const [feedback, setFeedback] = React.useState<CompetencyActionResult>({});
  const [toggling, setToggling] = React.useState(false);
  const [recomputing, setRecomputing] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const sharePath = token ? `/portfolio/${token}` : null;

  const handleToggle = async () => {
    setToggling(true);
    setFeedback({});
    const res = await togglePortfolioSharingAction(!isPublic);
    setFeedback(res);
    if (res.ok) {
      if (res.portfolioToken) setToken(res.portfolioToken);
      if (typeof res.isPortfolioPublic === "boolean") {
        setIsPublic(res.isPortfolioPublic);
      }
    }
    setToggling(false);
  };

  const handleRecompute = async () => {
    setRecomputing(true);
    setFeedback({});
    const res = await recomputeMyCompetencyAction();
    setFeedback(res);
    setRecomputing(false);
  };

  const handleCopy = async () => {
    if (!sharePath) return;
    const fullUrl = `${window.location.origin}${sharePath}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              {isPublic ? (
                <Globe className="size-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Lock className="size-4 text-slate-500" aria-hidden="true" />
              )}
              Chia sẻ Portfolio Năng lực số cho Nhà tuyển dụng
            </CardTitle>
            <CardDescription>
              Bật chia sẻ công khai để tạo liên kết ẩn danh hiển thị Biểu đồ năng lực số 5 trục đã xác thực bởi nhà trường.
            </CardDescription>
          </div>
          <Badge variant={isPublic ? "success" : "secondary"}>
            {isPublic ? "Đang chia sẻ công khai" : "Đang riêng tư"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ActionFeedback state={feedback} />

        {isPublic && sharePath ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
            <span className="truncate font-mono font-semibold text-emerald-950">
              {sharePath}
            </span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Đã sao chép" : "Sao chép link"}
              </Button>
              <Button asChild size="sm">
                <Link href={sharePath} target="_blank">
                  Mở Portfolio
                  <ExternalLink className="size-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={handleToggle} disabled={toggling}>
            {toggling ? <Loader2 className="size-4 animate-spin" /> : null}
            {isPublic ? "Tắt chia sẻ công khai" : "Bật chia sẻ & Tạo link Portfolio"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleRecompute}
            disabled={recomputing}
          >
            {recomputing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Chụp mốc năng lực mới
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
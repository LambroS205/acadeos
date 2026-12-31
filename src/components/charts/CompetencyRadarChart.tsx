"use client";

import * as React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CompetencyScores } from "@/lib/competency";

export interface CompetencyTrendPoint {
  dateLabel: string;
  overallScore: number;
}

export function CompetencyRadarChart({
  scores,
  primaryColor = "#1d4ed8",
  trend = [],
}: {
  scores: CompetencyScores;
  primaryColor?: string;
  trend?: CompetencyTrendPoint[];
}) {
  const radarData = React.useMemo(
    () => [
      { pillar: "Nền tảng", score: scores.foundationScore, fullMark: 100 },
      { pillar: "Chuyên ngành", score: scores.majorScore, fullMark: 100 },
      { pillar: "Hành chính công", score: scores.publicAdminScore, fullMark: 100 },
      { pillar: "Kỹ năng số", score: scores.digitalSkillScore, fullMark: 100 },
      { pillar: "NCKH & Hội nhập", score: scores.researchScore, fullMark: 100 },
    ],
    [scores]
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="h-80 w-full lg:col-span-7">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
            <PolarGrid stroke="#cbd5e1" />
            <PolarAngleAxis
              dataKey="pillar"
              tick={{ fill: "#334155", fontSize: 12, fontWeight: 600 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tickCount={6}
              tick={{ fill: "#64748b", fontSize: 10 }}
            />
            <Radar
              name="Điểm năng lực"
              dataKey="score"
              stroke={primaryColor}
              fill={primaryColor}
              fillOpacity={0.28}
              strokeWidth={2.5}
            />
            <Tooltip
              formatter={(value) => [`${Number(value ?? 0).toFixed(1)} / 100`, "Điểm trục"]}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-col justify-between gap-4 lg:col-span-5">
        <div className="space-y-2.5">
          {radarData.map((item) => (
            <div key={item.pillar} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">{item.pillar}</span>
                <span className="font-mono font-semibold text-foreground">
                  {item.score.toFixed(1)} / 100
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(0, Math.min(100, item.score))}%`,
                    backgroundColor: primaryColor,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {trend.length >= 2 ? (
          <div className="rounded-lg border border-border bg-slate-50/70 p-3">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              Xu hướng điểm tổng hợp qua các mốc snapshot
            </p>
            <div className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} width={28} />
                  <Tooltip formatter={(v) => [`${Number(v ?? 0).toFixed(1)} / 100`, "Tổng hợp"]} />
                  <Line
                    type="monotone"
                    dataKey="overallScore"
                    stroke={primaryColor}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
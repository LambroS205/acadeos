"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  AlertDistributionResult,
  DepartmentCompetencyAnalyticsResult,
  SlaAnalyticsResult,
} from "@/lib/alerts";

const SEVERITY_COLORS: Record<string, string> = {
  LOW: "#0284c7",
  MEDIUM: "#d97706",
  CRITICAL: "#dc2626",
};

const ALERT_STATUS_COLORS: Record<string, string> = {
  OPEN: "#dc2626",
  ACKNOWLEDGED: "#d97706",
  RESOLVED: "#059669",
};

export function AdminExecutiveCharts({
  sla,
  competency,
  alerts,
  primaryColor = "#1d4ed8",
  orgName,
}: {
  sla: SlaAnalyticsResult;
  competency: DepartmentCompetencyAnalyticsResult;
  alerts: AlertDistributionResult;
  primaryColor?: string;
  orgName: string;
}) {
  const radarData = React.useMemo(
    () => [
      { pillar: "Nền tảng", score: competency.avgScores.foundationScore, fullMark: 100 },
      { pillar: "Chuyên ngành", score: competency.avgScores.majorScore, fullMark: 100 },
      { pillar: "Hành chính công", score: competency.avgScores.publicAdminScore, fullMark: 100 },
      { pillar: "Kỹ năng số", score: competency.avgScores.digitalSkillScore, fullMark: 100 },
      { pillar: "NCKH & HN", score: competency.avgScores.researchScore, fullMark: 100 },
    ],
    [competency.avgScores]
  );

  const nonZeroSeverities = React.useMemo(
    () => alerts.bySeverity.filter((item) => item.count > 0),
    [alerts.bySeverity]
  );

  return (
    <div className="space-y-6">
      {/* 1. One-stop SLA Analytics */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Tỷ lệ SLA hồ sơ một cửa theo thủ tục</CardTitle>
            <CardDescription>
              So sánh số hồ sơ đúng hạn và quá hạn SLA tại {orgName} (Tỷ lệ đúng hạn: {sla.onTimeRatePct}%).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sla.byProcedure.length === 0 ? (
              <EmptyChartState text="Chưa có hồ sơ một cửa nào được nộp trong tổ chức này." />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sla.byProcedure}
                    margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="code" tick={{ fontSize: 11, fill: "#334155" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip
                      formatter={(val, name) => [
                        `${Number(val ?? 0)} hồ sơ`,
                        String(name),
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      dataKey="onTime"
                      name="Đúng hạn SLA"
                      stackId="sla"
                      fill="#059669"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="overdue"
                      name="Quá hạn SLA"
                      stackId="sla"
                      fill="#dc2626"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Phân bổ hồ sơ theo trạng thái</CardTitle>
            <CardDescription>
              Tổng {sla.total} hồ sơ ({sla.completed} đã kết thúc · {sla.dueSoon} sắp đến hạn).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sla.total === 0 ? (
              <EmptyChartState text="Chưa có dữ liệu trạng thái hồ sơ để hiển thị." />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sla.byStatus}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={108}
                      tick={{ fontSize: 11, fill: "#334155" }}
                    />
                    <Tooltip formatter={(val) => [`${Number(val ?? 0)} hồ sơ`, "Số lượng"]} />
                    <Bar dataKey="count" name="Số hồ sơ" fill={primaryColor} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 2. Competency 5-axis & By Department */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Biểu đồ năng lực số trung bình (5 trục)</CardTitle>
            <CardDescription>
              Tổng hợp từ snapshot năng lực mới nhất của {competency.totalStudents} sinh viên.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {competency.totalStudents === 0 ? (
              <EmptyChartState text="Chưa có snapshot Biểu đồ năng lực số cho sinh viên trong tổ chức." />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                    <PolarGrid stroke="#cbd5e1" />
                    <PolarAngleAxis
                      dataKey="pillar"
                      tick={{ fill: "#334155", fontSize: 11, fontWeight: 600 }}
                    />
                    <PolarRadiusAxis
                      angle={90}
                      domain={[0, 100]}
                      tickCount={6}
                      tick={{ fill: "#64748b", fontSize: 10 }}
                    />
                    <Radar
                      name="Điểm TB toàn trường"
                      dataKey="score"
                      stroke={primaryColor}
                      fill={primaryColor}
                      fillOpacity={0.28}
                      strokeWidth={2.5}
                    />
                    <Tooltip
                      formatter={(value) => [
                        `${Number(value ?? 0).toFixed(1)} / 100`,
                        "Trung bình",
                      ]}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Điểm năng lực số trung bình theo Khoa / Đơn vị</CardTitle>
            <CardDescription>
              So sánh điểm tổng hợp và các trục năng lực giữa các đơn vị đào tạo trực thuộc.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {competency.byDepartment.length === 0 ? (
              <EmptyChartState text="Chưa có dữ liệu điểm năng lực số theo khoa để so sánh." />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={competency.byDepartment}
                    margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="departmentCode"
                      tick={{ fontSize: 11, fill: "#334155" }}
                    />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip
                      formatter={(val, name) => [
                        `${Number(val ?? 0).toFixed(1)} / 100`,
                        String(name),
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      dataKey="avgOverall"
                      name="Tổng hợp TB"
                      fill={primaryColor}
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="digitalSkill"
                      name="Kỹ năng số"
                      fill="#0284c7"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="research"
                      name="NCKH & HN"
                      fill="#7c3aed"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 3. Early Warning Alerts Distribution */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Tỷ lệ cảnh báo sớm theo 3 mức độ</CardTitle>
            <CardDescription>
              Phân loại LOW / MEDIUM / CRITICAL trên tổng {alerts.total} cảnh báo học vụ.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {alerts.total === 0 ? (
              <EmptyChartState text="Chưa có cảnh báo sớm học vụ nào được ghi nhận." />
            ) : (
              <div className="grid items-center gap-4 sm:grid-cols-2">
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroSeverities}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {nonZeroSeverities.map((entry) => (
                          <Cell
                            key={entry.severity}
                            fill={SEVERITY_COLORS[entry.severity] ?? "#64748b"}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => [`${Number(val ?? 0)} cảnh báo`, "Số lượng"]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2.5 text-sm">
                  {alerts.bySeverity.map((item) => {
                    const pct =
                      alerts.total > 0
                        ? Math.round((item.count / alerts.total) * 1000) / 10
                        : 0;
                    return (
                      <div
                        key={item.severity}
                        className="flex items-center justify-between rounded-lg border border-border bg-slate-50/70 px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="size-3 rounded-full"
                            style={{ backgroundColor: SEVERITY_COLORS[item.severity] }}
                          />
                          <span className="font-medium text-foreground">{item.label}</span>
                        </div>
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Tiến độ xử lý cảnh báo sớm</CardTitle>
            <CardDescription>
              Theo dõi trạng thái tiếp nhận và tư vấn sinh viên (Đang mở → Đã tiếp nhận → Đã xử lý).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {alerts.total === 0 ? (
              <EmptyChartState text="Chưa có dữ liệu trạng thái xử lý cảnh báo sớm." />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={alerts.byStatus}
                    margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#334155" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip formatter={(val) => [`${Number(val ?? 0)} cảnh báo`, "Số lượng"]} />
                    <Bar dataKey="count" name="Số cảnh báo" radius={[6, 6, 0, 0]}>
                      {alerts.byStatus.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={ALERT_STATUS_COLORS[entry.status] ?? "#64748b"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function EmptyChartState({ text }: { text: string }) {
  return (
    <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-border bg-slate-50/60 px-6 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
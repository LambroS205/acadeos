import { Resend } from "resend";

export interface OneStopEmailParams {
  to: string;
  studentName: string;
  orgName: string;
  requestCode: string;
  procedureName: string;
  status: "NEED_REVISION" | "ISSUED" | "REJECTED";
  note?: string;
  verifyUrl?: string;
}

export async function sendOneStopNotificationEmail(
  params: OneStopEmailParams
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? "AcadeOS <onboarding@resend.dev>";

  if (!apiKey || apiKey.includes("<your")) {
    return { sent: false, skipped: true };
  }

  const subjectMap: Record<OneStopEmailParams["status"], string> = {
    NEED_REVISION: `[${params.orgName}] Yêu cầu bổ sung hồ sơ ${params.requestCode}`,
    ISSUED: `[${params.orgName}] Đã cấp phát văn bản điện tử ${params.requestCode}`,
    REJECTED: `[${params.orgName}] Thông báo từ chối hồ sơ ${params.requestCode}`,
  };

  const headingMap: Record<OneStopEmailParams["status"], string> = {
    NEED_REVISION: "Hồ sơ của bạn cần bổ sung thông tin / minh chứng",
    ISSUED: "Văn bản hành chính điện tử của bạn đã được cấp phát",
    REJECTED: "Hồ sơ của bạn chưa đủ điều kiện phê duyệt",
  };

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; color: #0f172a; line-height: 1.6; max-width: 560px;">
      <p style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">${params.orgName} · AcadeOS</p>
      <h2 style="margin: 8px 0 12px; font-size: 18px;">${headingMap[params.status]}</h2>
      <p>Xin chào <strong>${params.studentName}</strong>,</p>
      <p>Hồ sơ <strong>${params.requestCode}</strong> (${params.procedureName}) vừa được cập nhật trạng thái.</p>
      ${params.note ? `<p style="background: #f8fafc; border-left: 3px solid #1d4ed8; padding: 10px 12px;"><strong>Ghi chú từ cán bộ:</strong> ${params.note}</p>` : ""}
      ${params.verifyUrl ? `<p><a href="${params.verifyUrl}" style="display:inline-block; background:#1d4ed8; color:#ffffff; padding:10px 16px; border-radius:6px; text-decoration:none; font-weight:600;">Xác thực & Xem văn bản</a></p>` : ""}
      <p style="font-size: 12px; color: #64748b; margin-top: 24px;">Email tự động từ Hệ sinh thái quản trị đại học số AcadeOS.</p>
    </div>
  `;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: params.to,
      subject: subjectMap[params.status],
      html,
    });
    if (error) {
      console.warn("Resend email warning:", error.message);
      return { sent: false, error: error.message };
    }
    return { sent: true };
  } catch (err) {
    console.warn("Resend email exception:", err);
    return { sent: false, error: "Không gửi được email thông báo." };
  }
}

export interface EarlyWarningEmailParams {
  to: string;
  cc?: string[];
  studentName: string;
  studentCode: string;
  orgName: string;
  termName: string;
  severity: "MEDIUM" | "CRITICAL";
  reasons: string[];
  portalUrl?: string;
}

export async function sendEarlyWarningEmail(
  params: EarlyWarningEmailParams
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? "AcadeOS <onboarding@resend.dev>";

  if (!apiKey || apiKey.includes("<your")) {
    return { sent: false, skipped: true };
  }

  const isCritical = params.severity === "CRITICAL";
  const levelLabel = isCritical ? "Mức nghiêm trọng" : "Mức trung bình";
  const accentColor = isCritical ? "#dc2626" : "#d97706";
  const subject = `[${params.orgName}] Cảnh báo học vụ (${levelLabel}) – ${params.studentCode}`;

  const reasonsHtml = params.reasons
    .map((r) => `<li style="margin: 4px 0;">${r}</li>`)
    .join("");

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; color: #0f172a; line-height: 1.6; max-width: 580px;">
      <p style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">${params.orgName} · Cảnh báo sớm học vụ AcadeOS</p>
      <h2 style="margin: 8px 0 12px; font-size: 18px; color: ${accentColor};">Thông báo cảnh báo học vụ — ${levelLabel}</h2>
      <p>Xin chào <strong>${params.studentName}</strong> (${params.studentCode}),</p>
      <p>Hệ thống ghi nhận dấu hiệu rủi ro học vụ trong học kỳ <strong>${params.termName}</strong>:</p>
      <ul style="background: #f8fafc; border-left: 3px solid ${accentColor}; padding: 12px 16px 12px 28px; margin: 12px 0;">
        ${reasonsHtml}
      </ul>
      <p>Vui lòng chủ động trao đổi với Cố vấn học tập để được hỗ trợ kế hoạch học tập phù hợp trong học kỳ.</p>
      ${params.portalUrl ? `<p><a href="${params.portalUrl}" style="display:inline-block; background:${accentColor}; color:#ffffff; padding:10px 16px; border-radius:6px; text-decoration:none; font-weight:600;">Xem chi tiết cảnh báo</a></p>` : ""}
      <p style="font-size: 12px; color: #64748b; margin-top: 24px;">Email tự động từ Hệ sinh thái quản trị đại học số AcadeOS.</p>
    </div>
  `;

  try {
    const resend = new Resend(apiKey);
    const ccList = (params.cc ?? []).filter(
      (email) => Boolean(email) && email.toLowerCase() !== params.to.toLowerCase()
    );
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: params.to,
      ...(ccList.length > 0 ? { cc: ccList } : {}),
      subject,
      html,
    });
    if (error) {
      console.warn("Resend early warning warning:", error.message);
      return { sent: false, error: error.message };
    }
    return { sent: true };
  } catch (err) {
    console.warn("Resend early warning exception:", err);
    return { sent: false, error: "Không gửi được email cảnh báo sớm." };
  }
}
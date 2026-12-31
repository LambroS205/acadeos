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
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { requireActionRole, requireActionUser } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseOrganizationContext } from "@/lib/tenant";
import {
  canTransitionStatus,
  generateDocumentCode,
  parseProcedureFormSchema,
} from "@/lib/one-stop";
import { sendOneStopNotificationEmail } from "@/lib/email";
import { renderAdministrativePdfBuffer } from "@/components/pdf/AdministrativeDocumentPdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function buildFormEntries(
  rawPayload: unknown,
  rawSchema: unknown
): Array<{ label: string; value: string }> {
  const fields = parseProcedureFormSchema(rawSchema);
  const labelMap = new Map(fields.map((f) => [f.name, f.label]));
  if (!rawPayload || typeof rawPayload !== "object") return [];

  const entries: Array<{ label: string; value: string }> = [];
  for (const [k, v] of Object.entries(rawPayload as Record<string, unknown>)) {
    if (k.startsWith("_")) continue;
    const strVal = String(v ?? "").trim();
    if (!strVal) continue;
    entries.push({ label: labelMap.get(k) ?? k, value: strVal });
  }
  return entries;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireActionRole(["STAFF", "ORG_ADMIN"]);
    const { id: requestId } = await context.params;
    const orgId = session.organization.id;

    const svcReq = await prisma.serviceRequest.findFirst({
      where: { id: requestId, organizationId: orgId },
      include: {
        organization: true,
        template: true,
        student: {
          include: {
            department: { select: { name: true } },
            academicClass: { select: { code: true } },
          },
        },
        issuedDocument: true,
      },
    });

    if (!svcReq) {
      return NextResponse.json(
        { error: "Không tìm thấy hồ sơ trong phạm vi tổ chức." },
        { status: 404 }
      );
    }

    if (svcReq.issuedDocument) {
      return NextResponse.json(
        { error: "Hồ sơ này đã được cấp phát văn bản điện tử trước đó." },
        { status: 409 }
      );
    }

    const transition = canTransitionStatus({
      from: svcReq.status,
      to: "ISSUED",
      role: session.profile.role,
    });
    if (!transition.ok) {
      return NextResponse.json({ error: transition.reason }, { status: 400 });
    }

    const orgCtx = parseOrganizationContext(svcReq.organization);
    const documentCode = generateDocumentCode(orgCtx.branding.shortName);
    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      new URL(request.url).origin;
    const verifyUrl = `${origin}/verify/${documentCode}`;

    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 180,
    });

    const issuedAt = new Date();
    const formEntries = buildFormEntries(
      svcReq.payload,
      svcReq.template.formSchema
    );

    const pdfBuffer = await renderAdministrativePdfBuffer({
      branding: orgCtx.branding,
      documentCode,
      requestCode: svcReq.requestCode,
      procedureName: svcReq.template.name,
      studentName: svcReq.student.fullName,
      studentCode: svcReq.student.userCode,
      departmentName: svcReq.student.department?.name ?? null,
      classCode: svcReq.student.academicClass?.code ?? null,
      issuedAt,
      issuerName: session.profile.fullName,
      formEntries,
      qrDataUrl,
      verifyUrl,
    });
    const pdfPath = `${orgId}/${documentCode}.pdf`;
    const qrHash = createHash("sha256")
      .update(`${documentCode}|${svcReq.id}|${issuedAt.toISOString()}`)
      .digest("hex");

    const supabaseAdmin = createAdminClient();
    const { error: uploadErr } = await supabaseAdmin.storage
      .from("issued-pdfs")
      .upload(pdfPath, pdfBuffer, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadErr) {
      console.error("Upload issued PDF error:", uploadErr);
      return NextResponse.json(
        { error: "Không thể lưu tệp PDF lên Supabase Storage." },
        { status: 500 }
      );
    }

    await prisma.$transaction([
      prisma.issuedDocument.create({
        data: {
          organizationId: orgId,
          requestId: svcReq.id,
          documentCode,
          pdfPath,
          qrHash,
          issuedAt,
        },
      }),
      prisma.serviceRequest.update({
        where: { id: svcReq.id },
        data: { status: "ISSUED" },
      }),
      prisma.requestAuditLog.create({
        data: {
          organizationId: orgId,
          requestId: svcReq.id,
          actorId: session.profile.id,
          fromStatus: "APPROVED",
          toStatus: "ISSUED",
          note: `Đã phát hành văn bản điện tử PDF gắn mã QR (${documentCode}).`,
        },
      }),
    ]);

    await sendOneStopNotificationEmail({
      to: svcReq.student.email,
      studentName: svcReq.student.fullName,
      orgName: orgCtx.name,
      requestCode: svcReq.requestCode,
      procedureName: svcReq.template.name,
      status: "ISSUED",
      verifyUrl,
    });

    return NextResponse.json(
      {
        ok: true,
        documentCode,
        verifyUrl,
        pdfUrl: `/api/documents/${svcReq.id}/pdf`,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/documents/[id]/pdf error:", err);
    return NextResponse.json(
      { error: "Không thể sinh và phát hành văn bản PDF." },
      { status: 500 }
    );
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireActionUser();
    const { id: requestId } = await context.params;
    const orgId = session.organization.id;

    const svcReq = await prisma.serviceRequest.findFirst({
      where: { id: requestId, organizationId: orgId },
      include: { issuedDocument: true },
    });

    if (!svcReq || !svcReq.issuedDocument) {
      return NextResponse.json(
        { error: "Không tìm thấy văn bản đã cấp phát." },
        { status: 404 }
      );
    }

    if (
      session.profile.role === "STUDENT" &&
      svcReq.studentId !== session.profile.id
    ) {
      return NextResponse.json(
        { error: "Bạn không có quyền tải văn bản của sinh viên khác." },
        { status: 403 }
      );
    }

    const supabaseAdmin = createAdminClient();
    const { data: blob, error: dlErr } = await supabaseAdmin.storage
      .from("issued-pdfs")
      .download(svcReq.issuedDocument.pdfPath);

    if (dlErr || !blob) {
      return NextResponse.json(
        { error: "Không tải được tệp PDF từ kho lưu trữ." },
        { status: 404 }
      );
    }

    const arrayBuffer = await blob.arrayBuffer();
    const filename = `${svcReq.issuedDocument.documentCode}.pdf`;

    return new NextResponse(new Uint8Array(arrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/documents/[id]/pdf error:", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải văn bản PDF." },
      { status: 500 }
    );
  }
}
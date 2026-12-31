import { NextResponse } from "next/server";
import { requireActionRole } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateEvidenceFileMeta } from "@/lib/one-stop";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const session = await requireActionRole(["STUDENT"]);
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn tệp minh chứng cần tải lên." },
        { status: 400 }
      );
    }

    const maxMb = session.organization.settings.maxUploadMb ?? 5;
    const validation = validateEvidenceFileMeta({
      size: file.size,
      type: file.type,
      name: file.name,
      maxMb,
    });

    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const safeBaseName = file.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(-80);

    const storagePath = `${session.organization.id}/${session.profile.id}/${Date.now()}-${safeBaseName}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const supabaseAdmin = createAdminClient();
    const { error: uploadErr } = await supabaseAdmin.storage
      .from("evidences")
      .upload(storagePath, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      console.error("Evidence upload error:", uploadErr);
      return NextResponse.json(
        { error: "Không thể tải tệp lên kho lưu trữ minh chứng." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        attachment: {
          name: file.name,
          path: storagePath,
          mimeType: file.type,
          size: file.size,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/uploads/evidence error:", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải minh chứng." },
      { status: 500 }
    );
  }
}
import Link from "next/link";
import { Building2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function OrgNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Building2 className="size-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl">Không tìm thấy tổ chức</CardTitle>
          <CardDescription>
            Đường dẫn tổ chức không tồn tại hoặc đơn vị hiện đang tạm ngưng hoạt động trên hệ sinh thái AcadeOS.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Về trang chủ
            </Link>
          </Button>
          <Button asChild>
            <Link href="/login">Đăng nhập tập trung</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
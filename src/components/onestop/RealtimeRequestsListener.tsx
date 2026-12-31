"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Radio } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function RealtimeRequestsListener({
  organizationId,
  studentId,
}: {
  organizationId: string;
  studentId?: string;
}) {
  const router = useRouter();
  const [connected, setConnected] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;
    const supabase = createClient();
    const filter = studentId
      ? `student_id=eq.${studentId}`
      : `organization_id=eq.${organizationId}`;

    const channel = supabase
      .channel(`one-stop-${studentId ?? organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "service_requests",
          filter,
        },
        () => {
          router.refresh();
        }
      )
      .subscribe((status) => {
        if (!isMounted) return;
        setConnected(status === "SUBSCRIBED");
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [organizationId, studentId, router]);

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground">
      <Radio
        className={`size-3.5 ${connected ? "text-emerald-600" : "text-slate-400"}`}
        aria-hidden="true"
      />
      {connected ? "Realtime đang bật" : "Đang kết nối Realtime..."}
    </span>
  );
}
"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export interface ActionFeedbackState {
  ok?: boolean;
  message?: string;
  error?: string;
  details?: string[];
}

export function ActionFeedback({ state }: { state: ActionFeedbackState }) {
  if (!state.message && !state.error) return null;

  return (
    <div className="space-y-2" aria-live="polite">
      {state.message ? (
        <Alert variant={state.ok ? "success" : "warning"}>
          <CheckCircle2 aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}
      {state.error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      {state.details && state.details.length > 0 ? (
        <ul className="list-disc space-y-1 rounded-lg border border-amber-200 bg-amber-50/70 py-2.5 pl-8 pr-4 text-xs text-amber-900">
          {state.details.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
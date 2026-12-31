"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { useForm } from "react-hook-form";
import { signInAction, type AuthActionState } from "@/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoginInputSchema, type LoginInput } from "@/lib/auth-constants";

export interface LoginFormProps {
  orgSlug?: string;
  orgName?: string;
  nextPath?: string;
}

const INITIAL_STATE: AuthActionState = {};

export function LoginForm({ orgSlug, orgName, nextPath }: LoginFormProps) {
  const [state, formAction, isActionPending] = React.useActionState(
    signInAction,
    INITIAL_STATE
  );
  const [isTransitionPending, startTransition] = React.useTransition();
  const [showPassword, setShowPassword] = React.useState(false);

  const isPending = isActionPending || isTransitionPending;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginInputSchema),
    mode: "onBlur",
    defaultValues: {
      email: "",
      password: "",
      orgSlug: orgSlug ?? "",
      next: nextPath ?? "",
    },
  });

  const emailError = errors.email?.message ?? state.fieldErrors?.email;
  const passwordError = errors.password?.message ?? state.fieldErrors?.password;

  const onSubmit = handleSubmit((values) => {
    const fd = new FormData();
    fd.set("email", values.email);
    fd.set("password", values.password);
    if (orgSlug) fd.set("orgSlug", orgSlug);
    if (nextPath) fd.set("next", nextPath);
    startTransition(() => {
      formAction(fd);
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {state.error ? (
        <Alert variant="destructive" aria-live="polite">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">Email tài khoản</Label>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          spellCheck={false}
          enterKeyHint="next"
          placeholder={
            orgSlug ? `ten.nguoidung@${orgSlug}.edu.vn` : "ten.nguoidung@apag.edu.vn"
          }
          required
          disabled={isPending}
          aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "email-error" : undefined}
          {...register("email")}
        />
        {emailError ? (
          <p id="email-error" role="alert" className="text-xs font-medium text-red-600">
            {emailError}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Mật khẩu</Label>
          <span className="text-xs text-muted-foreground">
            Cấp qua quản trị viên đơn vị
          </span>
        </div>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            enterKeyHint="done"
            placeholder="Nhập mật khẩu"
            required
            disabled={isPending}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? "password-error" : undefined}
            className="pr-10"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            aria-pressed={showPassword}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {passwordError ? (
          <p id="password-error" role="alert" className="text-xs font-medium text-red-600">
            {passwordError}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang xác thực...
          </>
        ) : (
          <>
            <LogIn className="size-4" aria-hidden="true" />
            {orgName ? `Đăng nhập vào ${orgName}` : "Đăng nhập hệ thống"}
          </>
        )}
      </Button>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Hệ thống tự động định tuyến đến đúng cổng vai trò (Sinh viên, Cố vấn, Chuyên viên, Quản trị).
      </p>
    </form>
  );
}
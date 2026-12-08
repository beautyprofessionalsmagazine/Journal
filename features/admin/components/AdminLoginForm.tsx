"use client";

import { useActionState } from "react";

import {
  loginAdminAction,
  type AdminLoginState,
} from "@/features/admin/server/admin-auth-actions";
import { Button } from "@/shared/components/ui";

const initialState: AdminLoginState = {};

export function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginAdminAction,
    initialState,
  );

  return (
    <form noValidate action={formAction} className="mt-8 flex flex-col gap-5">
      <label className="bpm-field-label flex flex-col gap-2">
        Пароль
        <input
          aria-describedby={state.error ? "admin-login-error" : undefined}
          aria-invalid={Boolean(state.error)}
          autoComplete="current-password"
          autoFocus
          className="input-control min-h-12 px-4"
          name="password"
          required
          type="password"
        />
      </label>
      {state.error ? (
        <p
          className="[font-family:var(--font-editorial-sans)] text-sm text-red-700"
          id="admin-login-error"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}
      <Button
        disabled={isPending}
        feedback={state.error ? "error" : "idle"}
        feedbackLabel={state.error}
        isLoading={isPending}
        loadingLabel="Вход…"
        size="lg"
        type="submit"
      >
        Войти
      </Button>
    </form>
  );
}

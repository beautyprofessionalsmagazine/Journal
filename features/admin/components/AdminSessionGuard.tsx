"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, FormField, Modal } from "@/shared/components/ui";

/** Reauthenticate before a protected request, keeping the mounted form and its edits. */
export function AdminSessionGuard() {
  const [expired, setExpired] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const waiters = useRef<(() => void)[]>([]);
  useEffect(() => {
    const original = window.fetch.bind(window);
    let alive = true;
    let checking: Promise<boolean> | undefined;
    async function check() {
      checking ??= original("/api/admin/session", { cache: "no-store" })
        .then((r) => {
          if (r.status === 401 && alive) {
            setExpired(true);
            setOpen(true);
          }
          if (r.ok && alive) {
            setExpired(false);
            setOpen(false);
            waiters.current.splice(0).forEach((resolve) => resolve());
          }
          return r.status !== 401;
        })
        .finally(() => {
          checking = undefined;
        });
      return checking;
    }
    const guarded: typeof fetch = async (resource, init) => {
      const url = new URL(
        typeof resource === "string"
          ? resource
          : resource instanceof URL
            ? resource.href
            : resource.url,
        location.href,
      );
      const method = (
        init?.method ?? (resource instanceof Request ? resource.method : "GET")
      ).toUpperCase();
      const requestHeaders = new Headers(
        init?.headers ??
          (resource instanceof Request ? resource.headers : undefined),
      );
      const protectedWrite =
        url.origin === location.origin &&
        method !== "GET" &&
        method !== "HEAD" &&
        url.pathname !== "/api/admin/session" &&
        (url.pathname.startsWith("/admin") ||
          requestHeaders.has("Next-Action") ||
          url.pathname.startsWith("/api/articles") ||
          url.pathname.startsWith("/api/advertising/upload") ||
          url.pathname.startsWith("/api/lookbook/upload"));
      if (protectedWrite && !(await check()))
        await new Promise<void>((resolve) => waiters.current.push(resolve));
      return original(resource, init);
    };
    window.fetch = guarded;
    const refresh = () => {
      if (!document.hidden) void check().catch(() => {});
    };
    refresh();
    const interval = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      if (window.fetch === guarded) window.fetch = original;
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: data.get("password") }),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result.error || "Не удалось войти. Повторите попытку.");
        return;
      }
      setExpired(false);
      setOpen(false);
      waiters.current.splice(0).forEach((resolve) => resolve());
    } catch {
      setError("Нет соединения. Проверьте сеть и повторите вход.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {expired && !open && (
        <div className="admin-session-banner" role="status">
          Сессия истекла. Изменения остаются в форме.{" "}
          <Button size="sm" onClick={() => setOpen(true)}>
            Войти снова
          </Button>
        </div>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Сессия истекла"
        className="admin-session-modal"
      >
        <p>
          Войдите снова, чтобы продолжить. Несохранённые изменения останутся в
          форме.
        </p>
        <form onSubmit={login} className="admin-session-form">
          <FormField id="session-password" label="Пароль" error={error}>
            <input
              className="input-control"
              id="session-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
              aria-invalid={Boolean(error)}
            />
          </FormField>
          <Button
            type="submit"
            isLoading={busy}
            disabled={busy}
            feedback={error ? "error" : "idle"}
            feedbackLabel={error}
            loadingLabel="Вход…"
          >
            Войти
          </Button>
        </form>
      </Modal>
    </>
  );
}

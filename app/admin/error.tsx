"use client";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/shared/components/ui";
export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [sessionExpired, setSessionExpired] = useState(false);
  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => setSessionExpired(r.status === 401))
      .catch(() => {});
  }, []);
  return (
    <main className="admin-workspace">
      <div className="admin-container admin-error">
        <h1>
          {sessionExpired ? "Сессия истекла" : "Не удалось загрузить панель"}
        </h1>
        <p>
          {sessionExpired
            ? "Войдите снова, затем повторите загрузку."
            : "Соединение прервалось. Повторите попытку."}
        </p>
        <Button onClick={reset}>Повторить</Button>
        {sessionExpired && (
          <ButtonLink href="/admin/login" variant="secondary">
            Войти
          </ButtonLink>
        )}
      </div>
    </main>
  );
}

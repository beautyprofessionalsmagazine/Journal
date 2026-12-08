import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
export function AudienceNav({
  active,
}: {
  active: "subscriptions" | "distributors";
}) {
  return (
    <nav
      className="article-library-tabs"
      aria-label="Аудитория и распространение"
    >
      <Link
        href="/admin/subscriptions?channel=physical"
        aria-current={active === "subscriptions" ? "page" : undefined}
      >
        <Mail size={15} />
        Подписки
      </Link>
      <Link
        href="/admin/distributors"
        aria-current={active === "distributors" ? "page" : undefined}
      >
        <MapPin size={15} />
        Дистрибьюторы
      </Link>
    </nav>
  );
}

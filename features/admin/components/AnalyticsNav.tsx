import Link from "next/link";
import {
  Activity,
  Files,
  Megaphone,
  UsersRound,
  MapPin,
  BookOpen,
} from "lucide-react";
export const analyticsSections = [
  ["traffic", "Посещаемость", Activity],
  ["articles", "Статьи", Files],
  ["advertising", "Реклама", Megaphone],
  ["subscriptions", "Подписки", UsersRound],
  ["distribution", "Распространение", MapPin],
  ["editions", "Выпуски", BookOpen],
] as const;
export type AnalyticsSection = (typeof analyticsSections)[number][0];
export function AnalyticsNav({
  active,
  days = 30,
}: {
  active: AnalyticsSection;
  days?: number;
}) {
  return (
    <nav className="article-library-tabs" aria-label="Разделы аналитики">
      {analyticsSections.map(([key, label, Icon]) => (
        <Link
          key={key}
          href={`/admin/analytics${key === "traffic" ? "" : `/${key}`}?days=${days}`}
          aria-current={active === key ? "page" : undefined}
        >
          <Icon size={16} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

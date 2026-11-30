import Link from "next/link";
import { TextLink } from "@/shared/components/ui";
import { SITE } from "@/shared/seo/site";
import type { PublicNavigationItem } from "@/shared/config/navigation";

export function SiteFooter({
  navigation,
}: {
  navigation: PublicNavigationItem[];
}) {
  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="footer-grid">
          <div>
            <Link className="footer-wordmark" href="/">
              Beauty
              <br />
              <span>Professionals Magazine</span>
            </Link>
            <p>{SITE.description}</p>
            <p>ISSN {SITE.issn} · Online</p>
          </div>
          <nav aria-label="Publication">
            <h2>Explore</h2>
            {navigation.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.name}
              </Link>
            ))}
          </nav>
          <nav aria-label="Information">
            <h2>Information</h2>
            <Link href="/where-to-find">Print distribution</Link>
            <Link href="/contacts">Contact</Link>
            <Link href="/advertise">Advertise</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/user-agreement">User Agreement</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          © 2026 {SITE.name}
          <TextLink href="/archive">Browse the story archive</TextLink>
        </div>
      </div>
    </footer>
  );
}

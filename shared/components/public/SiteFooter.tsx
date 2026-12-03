import { EditorialIcon, iconForRoute } from "./EditorialIcon";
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
                <EditorialIcon name={iconForRoute(item.href)} size={20} />
                {item.name}
              </Link>
            ))}
          </nav>
          <nav aria-label="Information">
            <h2>Information</h2>
            <Link href="/where-to-find">
              <EditorialIcon name="pin" size={20} />
              Print distribution
            </Link>
            <Link href="/contacts">
              <EditorialIcon name="mail" size={20} />
              Contact
            </Link>
            <Link href="/advertise">
              <EditorialIcon name="advertise" size={20} />
              Advertise
            </Link>
            <Link href="/privacy-policy">
              <EditorialIcon name="privacy" size={20} />
              Privacy Policy
            </Link>
            <Link href="/user-agreement">
              <EditorialIcon name="book" size={20} />
              User Agreement
            </Link>
          </nav>
        </div>
        <div className="footer-bottom">
          © 2026 {SITE.name}
          <TextLink href="/archive">
            <EditorialIcon name="archive" size={20} /> Story archive
          </TextLink>
        </div>
      </div>
    </footer>
  );
}

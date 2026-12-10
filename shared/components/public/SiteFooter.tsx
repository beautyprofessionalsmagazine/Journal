"use client";
import { useEffect, useRef } from "react";
import { EditorialIcon, iconForRoute } from "./EditorialIcon";
import Link from "next/link";
import Image from "next/image";
import { SITE } from "@/shared/seo/site";
import type { PublicNavigationItem } from "@/shared/config/navigation";

export function SiteFooter({
  navigation,
}: {
  navigation: PublicNavigationItem[];
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const footer = ref.current!;
    const measure = () => footer.toggleAttribute("data-fits",footer.offsetHeight <= window.innerHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(footer);
    window.addEventListener("resize",measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener("resize",measure); };
  },[]);
  return (
    <footer ref={ref} className="site-footer centered-folio" onFocus={e=>{
      if (e.target.matches(":focus-visible") && getComputedStyle(e.currentTarget).position === "sticky") window.scrollTo(0,document.documentElement.scrollHeight);
    }}>
      <div className="site-container">

            <Link className="footer-wordmark" href="/" aria-label="Velvet home">
              <Image src="/images/velvet/wordmark-long.webp" alt="Velvet" width={1935} height={464} />
            </Link>
        <div className="footer-grid">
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
          </nav>
          <nav aria-label="Resources"><h2>Resources</h2>
            <Link href="/archive"><EditorialIcon name="archive" size={20} /> Story archive</Link>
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
          <span>© 2026 Velvet · ISSN {SITE.issn} · Online</span>
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}

"use client";
import { editorialRevealSelector, startEditorialReveals } from "@/features/site-layout/components/editorial-reveals";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname, useRouter } from "next/navigation";
import { type MouseEvent, type ReactNode, useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Public route wipes and staggered editorial entrances; native scroll stays in charge. */
export function MotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const appeared = useRef(false);
  const recovery = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { contextSafe } = useGSAP({ scope: root });

  useGSAP(
    () => {
      clearTimeout(recovery.current);
      const wasNavigating = pending.current;
      pending.current = false;
      const main = root.current?.querySelector(".site-shell #main-content");
      if (!main) {
        gsap.set(curtain.current, { scaleX: 0 });
        return;
      }
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        if (!appeared.current) {
          appeared.current = true;
          const header = root.current?.querySelector(".masthead-row");
          const hero = main.querySelector(".velvet-opening-art");
          const copy = main.querySelector(".velvet-opening-copy");
          if (header) gsap.from(header, { opacity: 0, y: -10, duration: .55, clearProps: "opacity,transform" });
          if (hero && !hero.closest(".camera-track")) gsap.from(hero, { opacity: 0, duration: 1, ease: "power2.out", clearProps: "opacity" });
          if (copy && !copy.closest(".camera-track")) gsap.from(copy, { opacity: 0, y: 18, duration: .8, delay: .15, ease: "power3.out", clearProps: "opacity,transform" });
        }
        if (wasNavigating) {
          gsap.to(curtain.current, {
            scaleX: 0,
            transformOrigin: "left center",
            duration: 0.6,
            ease: "expo.inOut",
            overwrite: true,
          });
          gsap.fromTo(
            main,
            { x: 40, opacity: 0.65 },
            {
              x: 0,
              opacity: 1,
              duration: 0.7,
              ease: "expo.out",
              clearProps: "transform,opacity",
              overwrite: true,
            },
          );
        }
        const opening = main.querySelector(".quiet-opening");
        if (opening) {
          gsap.fromTo(
            opening.querySelector(".opening-art"),
            { scale: 1.045, opacity: 0.65 },
            {
              scale: 1,
              opacity: 1,
              duration: 1.1,
              ease: "power3.out",
              clearProps: "transform,opacity",
            },
          );
          gsap.from(
            opening.querySelectorAll(
              ".editorial-title, .opening-deck, .opening-actions, .opening-folio",
            ),
            {
              y: 28,
              opacity: 0,
              duration: 0.75,
              stagger: 0.075,
              ease: "power3.out",
              clearProps: "transform,opacity",
            },
          );
        }
        const stopReveals = startEditorialReveals(main);
        const candidates = Array.from(
          main.querySelectorAll<HTMLElement>(
            ".editorial-section-heading, .information-heading, .desk-link, .feature-introduction, .home-story, .lead-story, .feature-spread, .conversion-band, .about-spread, .partner-card, .article-card, .article-opening-copy, .article-cover, .about-publication > section, .topic-index > a",
          ),
        );
        // Do not animate both a parent and its descendants or alter media crop transforms.
        const items = candidates.filter(
          (el) =>
            !el.closest(editorialRevealSelector) && !el.closest(".information-stage,.camera-scene") && !candidates.some((parent) => parent !== el && parent.contains(el)),
        );
        // Above-the-fold content must be readable without a first scroll event.
        const belowFold = items.filter((item) => item.getBoundingClientRect().top >= innerHeight);
        if (belowFold.length) gsap.set(belowFold, { y: 32, opacity: 0 });
        if (belowFold.length)
          ScrollTrigger.batch(belowFold, {
            start: "clamp(top 92%)",
            once: true,
            interval: 0.08,
            batchMax: 4,
            onEnter: contextSafe((batch: Element[]) => {
              gsap.to(batch, {
                y: 0,
                opacity: 1,
                duration: 0.75,
                stagger: 0.075,
                ease: "power3.out",
                clearProps: "transform,opacity",
                overwrite: true,
              });
            }),
          });
        for (const heading of main.querySelectorAll(
          ".editorial-section-heading, .feature-introduction",
        )) {
          gsap.fromTo(
            heading,
            { "--rule-scale": 0 },
            {
              "--rule-scale": 1,
              duration: 0.9,
              ease: "power3.inOut",
              scrollTrigger: {
                trigger: heading,
                start: "clamp(top 92%)",
                once: true,
              },
            },
          );
        }
        // Keyboard navigation must never land on an invisible entrance target.
        const revealFocus = contextSafe((event: FocusEvent) => {
          for (const item of items)
            if (item.contains(event.target as Node)) {
              gsap.killTweensOf(item);
              gsap.set(item, { clearProps: "transform,opacity" });
            }
        });
        main.addEventListener("focusin", revealFocus as EventListener);
        const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
        return () => {
          stopReveals();
          cancelAnimationFrame(frame);
          main.removeEventListener("focusin", revealFocus as EventListener);
        };
      });
      return () => {
        media.revert();
        clearTimeout(recovery.current);
      };
    },
    { scope: root, dependencies: [pathname], revertOnUpdate: true },
  );

  const navigate = (event: MouseEvent<HTMLDivElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const link = (event.target as Element).closest<HTMLAnchorElement>(
      "a[href]",
    );
    if (
      !link ||
      !link.closest(".site-shell") ||
      link.target ||
      link.hasAttribute("download")
    )
      return;
    const destination = new URL(link.href, location.href);
    if (
      destination.origin !== location.origin ||
      destination.pathname.startsWith("/admin") ||
      destination.pathname === location.pathname ||
      destination.hash
    )
      return;
    const main = root.current?.querySelector(".site-shell #main-content");
    if (!main) return;
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    gsap.to(main, {
      x: -24,
      opacity: 0.65,
      duration: 0.3,
      ease: "power2.in",
      overwrite: true,
    });
    gsap.fromTo(
      curtain.current,
      { scaleX: 0, transformOrigin: "right center" },
      {
        scaleX: 1,
        duration: 0.35,
        ease: "expo.inOut",
        overwrite: true,
        onComplete: () =>
          router.push(destination.pathname + destination.search),
      },
    );
    // A failed/slow navigation must not trap the current page behind the curtain.
    recovery.current = setTimeout(
      contextSafe(() => {
        pending.current = false;
        gsap.set(curtain.current, { scaleX: 0 });
        gsap.set(main, { clearProps: "transform,opacity" });
      }),
      4500,
    );
  };

  return (
    <div
      className="min-h-screen"
      ref={root}
      onClickCapture={(event) => contextSafe(navigate)(event)}
    >
      {children}
      <div
        ref={curtain}
        className="page-transition-curtain"
        aria-hidden="true"
      />
    </div>
  );
}

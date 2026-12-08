"use client";
import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./about.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);
export function AboutMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      for (const scene of root.current!.querySelectorAll<HTMLElement>(".about-passage-panel")) {
        gsap.fromTo(scene.querySelector("img"), { clipPath: "inset(0 30% 0 30% round 45% 45% 0 0)" }, {
          clipPath: "inset(0% 0% 0% 0% round 0% 0% 0% 0%)", ease: "none",
          scrollTrigger: { trigger: scene, start: "top 85%", end: "top 20%", scrub: true },
        });
      }
      gsap.fromTo(root.current!.querySelector(".about-creator img"), { filter: "brightness(0)" }, {
        filter: "brightness(1)", scrollTrigger: { trigger: ".about-creator", start: "top 80%", end: "top 25%", scrub: true },
      });
    });
    media.add("(min-width:900px) and (prefers-reduced-motion: no-preference)", () => {
      const issue = root.current!.querySelector<HTMLElement>(".about-issue")!;
      issue.dataset.live = "";
      gsap.fromTo(issue.querySelector(".about-issue-book"), { scale: .65, xPercent: -25 }, {
        scale: 1, scrollTrigger: { trigger: issue, start: "top bottom", end: "top top", scrub: true },
      });
      gsap.to(issue.querySelector(".about-issue-book"), {
        xPercent: 0, ease: "none", scrollTrigger: { trigger: issue, start: "top top", end: "bottom bottom", scrub: true },
      });
      gsap.fromTo(issue.querySelector(".about-issue-cover"), { rotateY: 0 }, {
        rotateY: -165, ease: "none", scrollTrigger: { trigger: issue, start: "top top", end: "bottom bottom", scrub: true },
      });
      return () => { delete issue.dataset.live; };
    });
    return () => media.revert();
  }, { scope: root });
  return <div ref={root} className="velvet-about">{children}</div>;
}

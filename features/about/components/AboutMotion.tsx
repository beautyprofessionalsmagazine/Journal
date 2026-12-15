"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { createCamera } from "../lib/camera";
import { hold, illustrations, pre } from "../lib/scenes";
import { createShelf } from "../lib/shelf";
import "./about.css";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

function premiere(stage: HTMLElement, travel: gsap.core.Timeline) {
  const hero = stage.querySelector(".premiere")!;
  const door = stage.querySelector(".door")!;
  gsap
    .timeline({ delay: 0.15 })
    .to(
      stage.querySelector(".curtain.top"),
      { yPercent: -100, duration: 1.6, ease: "expo.inOut" },
      0,
    )
    .to(
      stage.querySelector(".curtain.bottom"),
      { yPercent: 100, duration: 1.6, ease: "expo.inOut" },
      0,
    )
    .set(stage.querySelectorAll(".curtain"), { display: "none" }, 1.6)
    .from(
      hero.querySelector(".kicker"),
      { opacity: 0, letterSpacing: ".6em", duration: 1.4, ease: "power3.out" },
      0.7,
    )
    .from(
      hero.querySelectorAll("h1 span span"),
      { yPercent: 110, duration: 1.3, stagger: 0.12, ease: "expo.out" },
      0.9,
    )
    .from(
      hero.querySelector(".lede"),
      { opacity: 0, y: 16, duration: 1, ease: "power3.out" },
      1.4,
    )
    .fromTo(
      door.querySelector("path"),
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut" },
      1.3,
    )
    .from(door.querySelector("span"), { opacity: 0, duration: 0.6 }, 2.4);

  // The intro animates children only. Scrolling can dismiss their containers
  // at any time, including before the curtains have finished parting.
  travel
    .fromTo(
      hero,
      { opacity: 1, y: 0, filter: "blur(0px)" },
      {
        opacity: 0,
        y: -40,
        filter: "blur(10px)",
        duration: 0.25,
        ease: "power1.in",
        immediateRender: false,
      },
      0.02,
    )
    .fromTo(
      door,
      { opacity: 1 },
      { opacity: 0, duration: 0.06, immediateRender: false },
      pre + hold,
    );
}

function cinema(stage: HTMLElement, camera: ReturnType<typeof createCamera>) {
  const state = { time: -pre };
  const length = illustrations.length;
  const travel = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: stage.parentElement,
      start: "top top",
      end: "bottom bottom",
      scrub: 1,
    },
  });
  travel.to(
    state,
    {
      time: length,
      duration: length + pre,
      onUpdate: () => camera.render(state.time),
    },
    0,
  );
  premiere(stage, travel);
  const splits = Array.from(
    stage.querySelectorAll(".subtitle"),
    (subtitle, i) => {
      const start = pre + i + 1;
      const split = SplitText.create(subtitle.querySelector("h2")!, {
        type: "words,chars",
      });
      gsap.set(subtitle, { opacity: 0 });
      travel
        .set(subtitle, { opacity: 1 }, start + 0.02)
        .fromTo(
          split.chars,
          { opacity: 0 },
          { opacity: 1, stagger: 0.004, duration: 0.01 },
          start + 0.03,
        )
        .fromTo(
          subtitle.querySelector("p"),
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.1 },
          start + 0.18,
        )
        .to(subtitle, { opacity: 0, duration: 0.08 }, start + hold + 0.02);
      return split;
    },
  );
  const last = pre + length - 1;
  travel
    .to(
      stage.querySelector(".slate"),
      { opacity: 0, duration: 0.08 },
      last + hold + 0.02,
    )
    .to(
      stage.querySelectorAll(".grain,.bar,.vignette"),
      { opacity: 0, duration: 0.3 },
      last + hold + 0.1,
    )
    .to(
      stage.querySelector(".scene:last-of-type"),
      { opacity: 0, duration: 0.04 },
      last + 0.95,
    );
  return {
    render: () => camera.render(state.time),
    reset: () => splits.forEach((split) => split.revert()),
  };
}

function revealCreator(creator: HTMLElement) {
  const reveal = gsap
    .timeline({ paused: true, defaults: { ease: "expo.out" } })
    .from(
      creator.querySelectorAll(".portrait i"),
      {
        yPercent: (i: number) => (i % 2 ? 90 : -90),
        opacity: 0,
        duration: 1.5,
        stagger: { each: 0.07, from: "center" },
      },
      0,
    )
    .from(
      creator.querySelectorAll(".filled b"),
      { yPercent: 105, duration: 1.3, stagger: 0.12 },
      0.35,
    )
    .fromTo(
      creator.querySelectorAll(".outlined b"),
      { clipPath: "inset(0 0 100% 0)" },
      {
        clipPath: "inset(0 0 0% 0)",
        duration: 1.4,
        stagger: 0.12,
        ease: "power3.inOut",
      },
      0.9,
    )
    .from(
      creator.querySelectorAll(".creator-copy > *"),
      { opacity: 0, y: 24, duration: 1, stagger: 0.07 },
      1.2,
    );
  ScrollTrigger.create({
    trigger: creator,
    start: "top 62%",
    once: true,
    onEnter: () => reveal.play(),
  });
  const finish = () => reveal.progress(1);
  creator.addEventListener("focusin", finish);
  return () => creator.removeEventListener("focusin", finish);
}

export function AboutMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const host = root.current!;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const arches = host.querySelector<HTMLElement>("#arches")!;
        const stage = host.querySelector<HTMLElement>(".cinema")!;
        const issues = host.querySelector<HTMLElement>("#issues")!;
        const camera = createCamera(stage);
        const shelf = createShelf(
          host.querySelector<HTMLElement>(".editions-stage")!,
        );
        const state = { position: -0.8 };
        const length = illustrations.length + pre;
        host.dataset.motion = "";
        arches.style.height = 100 + 135 * length + "svh";
        issues.style.setProperty(
          "--duration",
          100 + 130 * (shelf?.count ?? 0) + "svh",
        );

        // Pin the ruler underneath the last opening with a 6vh lead. Its
        // playhead starts at the very same scroll coordinate as the camera ends.
        function measure() {
          const range = arches.offsetHeight - window.innerHeight;
          const overlap =
            (range * (1 - hold)) / length + window.innerHeight * 0.06;
          issues.style.setProperty("--overlap", overlap + "px");
          camera.measure();
          shelf?.measure();
          shelf?.draw(state.position);
        }
        measure();
        const film = cinema(stage, camera);
        film.render();
        if (shelf) {
          gsap.to(state, {
            position: shelf.count - 0.2,
            ease: "none",
            onUpdate: () => shelf.draw(state.position),
            scrollTrigger: {
              trigger: arches,
              start: "bottom bottom",
              endTrigger: issues,
              end: "bottom bottom",
              scrub: 1,
            },
          });
        }
        const stopCreator = revealCreator(
          host.querySelector<HTMLElement>("#creator")!,
        );
        const refresh = () => {
          measure();
          film.render();
        };
        // ScrollTrigger already debounces resize and orientation changes.
        ScrollTrigger.addEventListener("refreshInit", refresh);
        ScrollTrigger.refresh();
        return () => {
          ScrollTrigger.removeEventListener("refreshInit", refresh);
          stopCreator();
          film.reset();
          camera.reset();
          shelf?.reset();
          delete host.dataset.motion;
          arches.style.removeProperty("height");
          issues.style.removeProperty("--overlap");
          issues.style.removeProperty("--duration");
        };
      });
      return () => media.revert();
    },
    { scope: root },
  );
  return (
    <div ref={root} className="velvet-about">
      {children}
    </div>
  );
}

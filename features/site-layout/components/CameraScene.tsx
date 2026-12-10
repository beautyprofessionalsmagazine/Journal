"use client";
import { enableKeyboardReading } from "./keyboard-reading";
import NextImage from "next/image";
import { IssuePreview } from "./IssuePreview";
import { useEffect, useRef, type ReactNode } from "react";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function phase(p: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (p - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function CameraScene({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = root.current!;
    const scene = track.querySelector<HTMLElement>(".camera-scene")!;
    const art = scene.querySelector<HTMLElement>(".velvet-hero-image")!;
    const plant = scene.querySelector<HTMLElement>(".folded-silk")!;
    const copy = scene.querySelector<HTMLElement>(".velvet-opening-copy")!;
    const issue = scene.querySelector<HTMLElement>(".camera-issue")!;
    const philosophy = scene.querySelector<HTMLElement>(
      ".section-aboutMagazine",
    )!;
    const text = philosophy.querySelector<HTMLElement>(".velvet-introduction")!;
    const media = matchMedia(
      "(min-height: 600px) and (prefers-reduced-motion: no-preference)",
    );
    const tile = new Image();
    tile.alt = "";
    tile.className = "focus-tile";
    art.after(tile);
    let ready = false,
      frame = 0,
      width = 0,
      height = 0;
    function measure() {
      track.toggleAttribute(
        "data-camera",
        media.matches && !track.hasAttribute("data-reading"),
      );
      width = scene.clientWidth;
      height = scene.clientHeight;
      if (media.matches && text.scrollHeight + 150 > height)
        track.removeAttribute("data-camera");
      if (track.hasAttribute("data-camera") && !tile.src) {
        tile.src = "/images/velvet/cinematic-focus-closeup.webp";
        tile
          .decode()
          .then(() => {
            ready = true;
            if (track.isConnected) queue();
          })
          .catch(() => {});
      }
      draw();
    }
    function draw() {
      frame = 0;
      if (!track.hasAttribute("data-camera")) {
        for (const el of [plant, copy, philosophy, text, tile, issue])
          el.removeAttribute("style");
        art.style.transform = art.style.opacity = "";
        copy.inert = philosophy.inert = false;
        return;
      }
      const p = Math.max(
        0,
        Math.min(
          1,
          -track.getBoundingClientRect().top / (track.offsetHeight - height),
        ),
      );
      // Hold the complete opening before the user scrolls into the camera move.
      const approach = phase(p, 0.06, 0.45),
        slide = phase(p, 0.53, 0.93);
      const scale = Math.max(width / 1672, height / 941);
      const ox = (width - 1672 * scale) / 2,
        oy = height - 941 * scale;
      const cx = ox + 856 * scale,
        cy = oy + 734.5 * scale;
      const zoom = mix(1, 2.8, approach);
      const tx = cx * (1 - zoom),
        ty = mix(cy, height * 0.51, approach) - cy * zoom;
      const transform = `translate(${tx}px,${ty}px) scale(${zoom})`;
      const background = 1 - phase(p, 0.53, 0.78);
      art.style.transform = transform;
      art.style.opacity = String(background);
      tile.style.transform = `translate(${tx + (ox + 280 * scale) * zoom}px,${ty + (oy + 240 * scale) * zoom}px) scale(${scale * zoom})`;
      tile.style.opacity = String(ready ? phase(p, 0.17, 0.4) * background : 0);
      const small = width <= 700;
      const finalWidth = small
        ? Math.min(width * 0.54, (height * 0.29 * 296) / 213, 240)
        : Math.min(width * 0.3, 390);
      const startWidth = 296 * scale;
      const x = mix(
        tx + (ox + 708 * scale) * zoom,
        width * (small ? 0.5 : 0.73) - finalWidth / 2,
        slide,
      );
      const y = mix(
        ty + (oy + 628 * scale) * zoom,
        height * (small ? 0.77 : 0.52) - (finalWidth * 213) / 592,
        slide,
      );
      plant.style.transform = `translate(${x - (ox + 708 * scale)}px,${y - (oy + 628 * scale)}px) scale(${mix(zoom, finalWidth / startWidth, slide)})`;
      const intro = 1 - phase(p, 0, 0.23),
        reveal = phase(p, 0.72, 0.96);
      copy.style.opacity = String(intro);
      copy.style.transform = `translateY(${-45 * approach}px)`;
      copy.inert = intro < 0.2;
      text.style.opacity = String(reveal);
      text.style.transform = `translateY(${18 * (1 - reveal)}px)`;
      philosophy.inert = reveal < 0.5;
      issue.style.opacity = String(reveal);
      issue.style.transform = `translateY(${24 * (1 - reveal)}px)`;
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const resize = new ResizeObserver(measure);
    resize.observe(scene);
    resize.observe(text);
    media.addEventListener("change", measure);
    window.addEventListener("scroll", queue, { passive: true });
    measure();
    const releaseKeyboard = enableKeyboardReading(track, measure);
    return () => {
      releaseKeyboard();
      cancelAnimationFrame(frame);
      resize.disconnect();
      tile.remove();
      media.removeEventListener("change", measure);
      window.removeEventListener("scroll", queue);
    };
  }, []);
  return (
    <div ref={root} className="camera-track">
      <div className="camera-scene">
        {children}
        <div className="camera-issue">
          <IssuePreview />
          <NextImage className="camera-static-plant" src="/images/velvet/folded-silk.svg" alt="" width={296} height={213} unoptimized />
          <IssuePreview cover="novemberDecember" />
        </div>
      </div>
    </div>
  );
}

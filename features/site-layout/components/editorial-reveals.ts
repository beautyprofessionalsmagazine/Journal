import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export const editorialRevealSelector =
  ".editorial-home :is(.section-coverInterview,.section-latestStories,.section-professionalTopics)";
export function startEditorialReveals(main: Element) {
  const overlays: HTMLElement[] = [];
  const timelines = new Map<Element, gsap.core.Timeline>();
  for (const section of main.querySelectorAll(editorialRevealSelector)) {
    const timeline = gsap.timeline({
      paused: true,
      defaults: { ease: "power2.out" },
    });
    timelines.set(section, timeline);
    const letters = section.querySelectorAll(".letterpress-char");
    if (letters.length) {
      timeline.fromTo(
        letters,
        { y: ".7em", opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.48,
          stagger: { amount: 0.552 },
          clearProps: "transform,opacity",
        },
        0,
      );
      timeline.fromTo(
        letters,
        { color: "#626b4d" },
        {
          color: "#801d3d",
          duration: 0.3,
          stagger: { amount: 0.552 },
          clearProps: "color",
        },
        0.276,
      );
    }
    const cards = Array.from(
      section.querySelectorAll<HTMLElement>(
        ".home-story,.desk-link,.feature-spread",
      ),
    );
    const firstTop = cards[0]?.getBoundingClientRect().top || 0;
    const narrow = matchMedia("(max-width:760px)").matches;
    const lead = section.querySelector(".perspectives-center");
    cards.forEach((card, i) => {
      const media = card.querySelector<HTMLElement>(
        ".editorial-image,.desk-art",
      );
      if (!media) return;
      const overlay = document.createElement("span");
      overlay.className = "editorial-shutters";
      overlay.setAttribute("aria-hidden", "true");
      overlay.toggleAttribute("data-reverse", i % 2 === 1);
      for (let j = 0; j < 5; j++) overlay.append(document.createElement("i"));
      media.append(overlay);
      overlays.push(overlay);
      const laterRow =
        narrow && card.getBoundingClientRect().top > firstTop + 20;
      const row = laterRow
        ? gsap.timeline({
            scrollTrigger: {
              trigger: card,
              start: "clamp(top 90%)",
              once: true,
            },
          })
        : timeline;
      if (laterRow) timelines.set(card, row);
      const at = laterRow
        ? 0
        : lead
          ? lead.contains(card)
            ? 0
            : 0.13 *
              (1 +
                Array.from(
                  card.parentElement!.querySelectorAll(".home-story"),
                ).indexOf(card))
          : i * 0.065;
      row
        .from(card, { y: 32, duration: 1.2, clearProps: "transform" }, at)
        .to(
          overlay.children,
          { scaleY: 0, duration: 0.744, stagger: 0.114 },
          at,
        )
        .set(overlay, { display: "none" }, at + 1.2);
      row.fromTo(
        media,
        { "--image-scale": 1.085 },
        { "--image-scale": 1, duration: 1.2 },
        at,
      );
      const caption = card.querySelector(
        ".story-copy,.desk-legend,.desk-caption,.panorama-copy,.feature-copy",
      );
      if (caption)
        row.from(
          caption,
          {
            y: 14,
            opacity: 0,
            duration: 0.576,
            clearProps: "transform,opacity",
          },
          at + 0.624,
        );
    });
    ScrollTrigger.create({
      trigger: section,
      start: "clamp(top 80%)",
      once: true,
      onEnter: () => timeline.play(),
    });
  }
  const focus = (event: Event) => {
    const section = (event.target as Element).closest(editorialRevealSelector);
    if (section) timelines.get(section)?.progress(1);
    const card = (event.target as Element).closest(".home-story,.desk-link");
    if (card) timelines.get(card)?.progress(1);
  };
  main.addEventListener("focusin", focus);
  return () => {
    main.removeEventListener("focusin", focus);
    overlays.forEach((node) => node.remove());
  };
}

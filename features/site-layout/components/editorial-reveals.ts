import gsap from "gsap";

export const editorialRevealSelector =
  ".editorial-home :is(.section-coverInterview,.section-latestStories,.section-professionalTopics)";
export function startEditorialReveals(main: Element) {
  const overlays: HTMLElement[] = [];
  const textRestores: Array<() => void> = [];
  const timelines = new Map<Element, gsap.core.Timeline>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) {
      timelines.get(entry.target)?.play();
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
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
        ".editorial-image",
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
    observer.observe(section);
  }
  // Documentary image frames share the homepage shutters; illustrations keep their own motion.
  for (const frame of main.querySelectorAll<HTMLElement>(".article-card > a:first-child, .article-cover, .editorial-image, .panorama-frame")) {
    if (frame.closest(editorialRevealSelector) || !frame.querySelector("img")) continue;
    const overlay = document.createElement("span");
    overlay.className = "editorial-shutters";
    overlay.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 5; i++) overlay.append(document.createElement("i"));
    frame.append(overlay);
    overlays.push(overlay);
    const timeline = gsap.timeline({ paused: true })
      .to(overlay.children, { scaleY: 0, duration: .744, stagger: .114, ease: "power2.out" })
      .set(overlay, { display: "none" });
    timelines.set(frame, timeline);
    observer.observe(frame);
  }
  for (const heading of main.querySelectorAll<HTMLElement>("h1,h2,h3")) {
    if (heading.closest(".camera-scene,.information-stage") || heading.querySelector(".letterpress-char") || !heading.textContent?.trim()) continue;
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    const letters: HTMLElement[] = [];
    for (const node of nodes) {
      const wrapper = document.createElement("span");
      for (const word of (node.textContent || "").split(/(\s+)/)) {
        if (/^\s+$/.test(word)) { wrapper.append(word); continue; }
        const group = document.createElement("span");
        group.style.display = "inline-block";
        group.style.maxWidth = "100%";
        for (const char of word) {
          const letter = document.createElement("span");
          letter.className = "letterpress-char";
          letter.textContent = char;
          group.append(letter);
          letters.push(letter);
        }
        wrapper.append(group);
      }
      node.replaceWith(wrapper);
      textRestores.push(() => wrapper.replaceWith(node));
    }
    const timeline = gsap.timeline({ paused: true }).fromTo(letters,
      { y: ".7em", opacity: 0 },
      { y: 0, opacity: 1, duration: .48, stagger: { amount: .552 }, clearProps: "transform,opacity" });
    timelines.set(heading, timeline);
    observer.observe(heading);
  }
  const focus = (event: Event) => {
    for (const [target, timeline] of timelines) if (target.contains(event.target as Node)) timeline.progress(1);
    const section = (event.target as Element).closest(editorialRevealSelector);
    if (section) timelines.get(section)?.progress(1);
    const card = (event.target as Element).closest(".home-story,.desk-link");
    if (card) timelines.get(card)?.progress(1);
  };
  main.addEventListener("focusin", focus);
  return () => {
    observer.disconnect();
    main.removeEventListener("focusin", focus);
    overlays.forEach((node) => node.remove());
    textRestores.forEach((restore) => restore());
  };
}

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const sectionSelector = ".editorial-home :is(.section-coverInterview,.section-interviews,.section-latestStories,.section-professionalTopics,.section-featureIssue)";
export function startEditorialReveals(main: Element) {
  const overlays: HTMLElement[] = [];
  const timelines = new Map<Element, gsap.core.Timeline>();
  for (const section of main.querySelectorAll(sectionSelector)) {
    const timeline = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
    timelines.set(section, timeline);
    const letters = section.querySelectorAll(".letterpress-char");
    if (letters.length) {
      timeline.fromTo(letters, { y: ".7em", opacity: 0 }, { y: 0, opacity: 1, duration: .48, stagger: { amount: .552 }, clearProps: "transform,opacity" }, 0);
      timeline.fromTo(letters, { color: "#626b4d" }, { color: "#801d3d", duration: .3, stagger: { amount: .552 }, clearProps: "color" }, .276);
    }
    const cards = section.querySelectorAll<HTMLElement>(".home-story,.desk-link,.magazine-panorama,.feature-spread,.velvet-issue-story");
    cards.forEach((card, i) => {
      const media = card.querySelector<HTMLElement>(".editorial-image,.desk-art");
      if (!media) return;
      const overlay = document.createElement("span");
      overlay.className = "editorial-shutters";
      overlay.setAttribute("aria-hidden","true");
      overlay.toggleAttribute("data-reverse",i%2 === 1);
      for (let j=0; j<5; j++) overlay.append(document.createElement("i"));
      media.append(overlay);
      overlays.push(overlay);
      const at = i * .065;
      timeline.from(card,{y:32,duration:1.2,clearProps:"transform"},at)
        .to(overlay.children,{scaleY:0,duration:.744,stagger:.114},at)
        .set(overlay,{display:"none"},at+1.2);
      const image = media.querySelector("img");
      if (image) timeline.from(image,{scale:1.085,duration:1.2,clearProps:"scale"},at);
      const caption = card.querySelector(".story-copy,.desk-legend,.desk-caption,.panorama-copy,.feature-copy");
      if (caption) timeline.from(caption,{y:14,opacity:0,duration:.576,clearProps:"transform,opacity"},at+.624);
    });
    ScrollTrigger.create({trigger:section,start:"clamp(top 92%)",once:true,onEnter:()=>timeline.play()});
  }
  const focus = (event: Event) => {
    const section = (event.target as Element).closest(sectionSelector);
    if (section) timelines.get(section)?.progress(1);
  };
  main.addEventListener("focusin",focus);
  return () => { main.removeEventListener("focusin",focus); overlays.forEach(node=>node.remove()); };
}

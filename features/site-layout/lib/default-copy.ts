import { SITE } from "@/shared/seo/site";
import type { LayoutInventory, SectionConfig } from "./registry";
/** Mirrors the publication's existing fallback copy; never invents editorial records. */
export function sectionDefaultCopy(
  section: SectionConfig,
  inventory: LayoutInventory,
): SectionConfig["copy"] {
  const copy: Record<string, SectionConfig["copy"]> = {
    hero: {
      eyebrow: "The magazine for beauty professionals",
      title: "The People Shaping Beauty",
      description:
        "Interviews, expert articles and ideas for the people behind beauty.",
      ctaLabel: inventory.issues.length
        ? "Read the latest issue"
        : "Explore the stories",
      ctaHref: inventory.issues.length ? "/current-issue" : "/articles",
    },
    coverInterview: { eyebrow: "Editorial feature" },
    latestStories: {
      title: "Latest stories",
      ctaLabel: "All stories",
      ctaHref: "/articles",
    },
    interviews: {
      title: "In conversation",
      ctaLabel: "All stories",
      ctaHref: "/articles",
    },
    aboutMagazine: {
      eyebrow: "About the magazine",
      title: "A magazine made for beauty professionals",
      description: SITE.description,
      ctaLabel: "More about us",
      ctaHref: "/about",
    },
    advertiseCTA: {
      eyebrow: "Advertising",
      title: "Reach readers through a considered placement.",
      description:
        "Explore the available advertising formats and send a campaign brief. Editorial submissions are reviewed separately through our contact page.",
      ctaLabel: "Advertising formats",
      ctaHref: "/advertise",
    },
    partners: { title: "Our partners" },
    professionalTopics: { title: "Explore the editorial desks" },
    distribution: {
      eyebrow: "The printed magazine",
      title: inventory.distributionCount
        ? "Find a copy of the magazine."
        : "Bring the magazine to your studio.",
      description: inventory.distributionCount
        ? `${inventory.distributionCount} approved pickup locations are listed in the directory.`
        : "No pickup locations are listed yet. Salons, schools and clinics can request printed copies; requests are reviewed by the magazine.",
      ctaLabel: inventory.distributionCount
        ? "Find a copy"
        : "Request printed copies",
      ctaHref: inventory.distributionCount ? "/where-to-find" : "/subscribe",
    },
  };
  return { ...copy[section.type], ...section.copy };
}

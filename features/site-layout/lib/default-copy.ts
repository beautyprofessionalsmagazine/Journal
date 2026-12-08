import type { LayoutInventory, SectionConfig } from "./registry";
/** Mirrors the publication's existing fallback copy; never invents editorial records. */
export function sectionDefaultCopy(
  section: SectionConfig,
  inventory: LayoutInventory,
): SectionConfig["copy"] {
  const copy: Record<string, SectionConfig["copy"]> = {
    hero: {
      eyebrow: "The Spark of Life",
      title: "Let’s grow the beauty together",
      description:
        "The people, craft and ideas shaping beauty. Individual stories, connected through every issue.",
      ctaLabel: "Explore the stories",
      ctaHref: "/articles",
    },
    coverInterview:
      section.variant === "lead"
        ? {
            eyebrow: "Featured editorial",
            title: "People & Perspectives",
            description:
              "Individual voices. Shared experience. Stories from across the beauty industry.",
          }
        : { eyebrow: "Editorial feature" },
    featureIssue: { title: "From the Magazine" },
    latestStories: {
      title: "Latest Stories",
      ctaLabel: "All stories",
      ctaHref: "/articles",
    },
    interviews: {
      title: "In Conversation",
      ctaLabel: "All stories",
      ctaHref: "/articles",
    },
    aboutMagazine: {
      eyebrow: "Our philosophy",
      title: "Beauty is the spark of life.",
      description:
        "Beauty is not perfection or appearance alone. It is the small, human presence that brings meaning to the ordinary. BeautyPro is an independent publication for the people, craft and ideas shaping the beauty industry.",
      ctaLabel: "About the magazine",
      ctaHref: "/about",
    },
    advertiseCTA: {
      eyebrow: "Advertising",
      title: "Let’s create something together.",
      description:
        "Explore the available advertising formats and send a campaign brief. Editorial submissions are reviewed separately through our contact page.",
      ctaLabel: "Advertising formats",
      ctaHref: "/advertise",
    },
    partners: { title: "Our Partners" },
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

import holes from "./holes.json";

export const scenes = [
  {
    key: "garden-c",
    reel: "I · Opening",
    title: "The Spark of Life",
    body: "An editorial magazine about the people, the practice and the perspective behind beauty.",
  },
  {
    key: "beauty-l",
    reel: "II · Purpose",
    title: "For the people behind beauty.",
    body: "Interviews, style, beauty, culture and professional insight for the beauty industry.",
  },
  {
    key: "architecture-r",
    reel: "III · Practice",
    title: "Practice. People. Perspective.",
    body: "Discover the work and experiences of the people contributing to the industry.",
  },
  {
    key: "spark-l",
    reel: "IV · Voices",
    title: "Every story carries a name.",
    body: "A practice and a point of view — each with its author’s credit and original publication date.",
  },
  {
    key: "still-life-r",
    reel: "V · Editions",
    title: "A publication to spend time with.",
    body: "Read one story, then follow another perspective. Together they form the magazine.",
  },
] as const;

export const illustrations = scenes.map((scene) => ({
  ...scene,
  ...holes[scene.key],
}));
export const pre = 0.3;
export const hold = 0.45;

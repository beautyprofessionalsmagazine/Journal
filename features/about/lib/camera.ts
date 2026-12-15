import { hold, illustrations, pre } from "./scenes";

export const clamp = (x: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

const width = 1672;
const height = 941;
const sides: Record<string, string> = {
  c: "centre door",
  l: "left arch",
  r: "right arch",
};

// Keep the entire traced opening in view at rest. On narrow screens, favour
// the exit rectangle when the full opening would exceed the frame.
function centre(
  size: number,
  half: number,
  pad: number,
  start: number,
  end: number,
  exitStart: number,
  exitEnd: number,
) {
  const space = half - pad;
  if (end - start > 2 * space) {
    start = exitStart;
    end = exitEnd;
  }
  return clamp(clamp(size / 2, end - space, start + space), half, size - half);
}

function fit(scene: (typeof illustrations)[number], w: number, h: number) {
  const scale = Math.max(w / width, h / height);
  const hw = w / (2 * scale),
    hh = h / (2 * scale);
  const distance = (ratio: string) =>
    Math.abs(Math.log((Number(ratio) * h) / w));
  const [, [x0, y0, x1, y1]] = Object.entries(scene.boxes).reduce((a, b) =>
    distance(a[0]) < distance(b[0]) ? a : b,
  );
  const [left, top, right, bottom] = scene.bbox;
  return {
    x: centre(width, hw, Math.min(90, hw * 0.16), left, right, x0, x1),
    y: centre(height, hh, Math.min(60, hh * 0.1), top, bottom, y0, y1),
    exitX: (x0 + x1) / 2,
    exitY: (y0 + y1) / 2,
    scale,
    zoom: 1.1 * Math.max((2 * hw) / (x1 - x0), (2 * hh) / (y1 - y0)),
  };
}

export function createCamera(stage: HTMLElement) {
  const frames = Array.from(
    stage.querySelectorAll<SVGSVGElement>(".scene"),
    (svg) => ({
      svg,
      camera: svg.querySelector("g")!,
      mask: svg.querySelector("mask image")!,
    }),
  );
  const bars = stage.querySelectorAll<HTMLElement>(".bar");
  const door = stage.querySelector<HTMLElement>(".door")!;
  const [slate, clock] = stage.querySelectorAll(".slate span");
  let w: number, h: number, fits: ReturnType<typeof fit>[];

  function measure() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    fits = illustrations.map((scene) => fit(scene, w, h));
    frames.forEach(({ svg }) => svg.setAttribute("viewBox", `0 0 ${w} ${h}`));
  }

  function render(time: number) {
    const index = clamp(Math.floor(time), 0, frames.length - 1);
    const scene = illustrations[index];
    const p = clamp((time - index - hold) / (1 - hold));
    const pan = smooth(p);
    const f = fits[index];
    const scale = f.scale * f.zoom ** (p ** 1.3);
    const hw = w / (2 * scale),
      hh = h / (2 * scale);
    const x = clamp(lerp(f.x, f.exitX, pan), hw, width - hw);
    const y = clamp(lerp(f.y, f.exitY, pan), hh, height - hh);
    const screenX = (point: number) => (point - x) * scale + w / 2;
    const screenY = (point: number) => (point - y) * scale + h / 2;

    // The camera transforms the art and its luminance mask together. Only
    // the current frame and the view beyond its door need to be painted.
    frames.forEach(
      ({ svg }, i) =>
        (svg.style.visibility =
          i === index || i === index + 1 ? "visible" : "hidden"),
    );
    const current = frames[index];
    current.camera.setAttribute(
      "transform",
      `translate(${screenX(0)} ${screenY(0)}) scale(${scale})`,
    );
    current.mask.setAttribute("opacity", String(smooth(clamp(p / 0.34))));
    current.svg.style.filter = "";
    const next = frames[index + 1];
    if (next) {
      const base = fits[index + 1];
      const dx = screenX(f.exitX),
        dy = screenY(f.exitY);
      next.camera.setAttribute(
        "transform",
        `translate(${dx} ${dy}) scale(${lerp(0.84, 1, pan)}) translate(${w / 2 - dx} ${h / 2 - dy}) scale(${base.scale}) translate(${-base.x} ${-base.y})`,
      );
      next.mask.setAttribute("opacity", "0");
      next.svg.style.filter = `brightness(${lerp(1.16, 1, pan)}) saturate(${lerp(0.72, 1, pan)})`;
    }
    if (index === 0 && p < 0.25) {
      const doorWidth = scene.size[0] * scale;
      const margin = Math.max(10, doorWidth * 0.18);
      const left = screenX(scene.at[0]) - margin;
      const ringWidth = doorWidth + 2 * margin;
      Object.assign(door.style, {
        left: left + "px",
        top: screenY(scene.at[1]) - margin + "px",
        width: ringWidth + "px",
        height: scene.size[1] * scale + margin + "px",
      });
      door.style.setProperty(
        "--label-offset",
        Math.min(0, w - left - ringWidth / 2 - 74) + "px",
      );
    }
    bars.forEach(
      (bar) => (bar.style.height = Math.sin(Math.PI * p) * 12 + "vh"),
    );
    const label =
      time < 0
        ? "Opening titles"
        : `Scene ${scene.reel} — ${p > 0.02 ? "through the " + sides[scene.side] : "hold"}`;
    if (slate.textContent !== label) slate.textContent = label;
    const seconds = Math.floor((time + pre) * 23.4);
    const code = [0, Math.floor(seconds / 60), seconds % 60]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
    if (clock.textContent !== code) clock.textContent = code;
  }

  function reset() {
    frames.forEach(({ svg, camera, mask }) => {
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      svg.style.visibility = svg.style.filter = "";
      camera.removeAttribute("transform");
      mask.setAttribute("opacity", "0");
    });
  }
  return { measure, render, reset };
}

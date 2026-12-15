import { clamp, lerp, smooth } from "./camera";

function envelope(
  d: number,
  start: number,
  rise: number,
  end: number,
  fall: number,
) {
  return (
    smooth(clamp((d - start) / rise)) * (1 - smooth(clamp((d - end) / fall)))
  );
}

export function createShelf(stage: HTMLElement) {
  const volumes = Array.from(
    stage.querySelectorAll<HTMLElement>(".volume"),
    (volume) => {
      const first = Number(volume.dataset.month),
        last = Number(volume.dataset.end);
      return {
        volume,
        first,
        last,
        month: (first + last) / 2,
        book: volume.querySelector<HTMLElement>(".book"),
        leaf: volume.querySelector<HTMLElement>(".leaf"),
        spine: volume.querySelector<HTMLElement>(".spine")!,
        caption: volume.parentElement!.querySelector<HTMLElement>(".caption")!,
      };
    },
  );
  if (!volumes.length) return;
  const ruler = stage.querySelector<HTMLElement>(".ruler")!;
  const months = Array.from(ruler.querySelectorAll("span"));
  const bead = ruler.querySelector("i")!;
  const count = stage.querySelector(".count")!;
  const fraction = (m: number) =>
    (m - Number(months[0].dataset.month) + 0.5) / months.length;
  const ratio = 1.4147;
  let width: number,
    height: number,
    mobile: boolean,
    landscape: boolean,
    page: number;
  let shelfX: number, shelfY: number, shelfWidth: number;

  function measure() {
    const bounds = stage.getBoundingClientRect();
    const line = ruler.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    landscape = width >= 520 && window.innerHeight <= 540;
    mobile = width < 768 && !landscape;
    shelfX = line.left - bounds.left;
    shelfY = line.top - bounds.top;
    shelfWidth = line.width;
    page = mobile
      ? Math.min(width * 0.4, (height * (height < 575 ? 0.24 : 0.3)) / ratio)
      : Math.min(
          width * 0.2,
          Math.max(height - 300, height * 0.32) / ratio,
          330,
        );
    stage.style.setProperty("--page", page + "px");
  }

  function draw(position: number) {
    volumes.forEach(({ volume, book, leaf, spine, caption, month }, j) => {
      const d = position - j;
      const lift = envelope(d, -0.5, 0.2, 0.55, 0.25);
      const open = book ? envelope(d, -0.3, 0.18, 0.42, 0.13) : 0;
      const swing = Math.sin(Math.PI * lift);
      const bookWidth = page * (0.14 + 0.86 * lift + open);
      const bookHeight = page * ratio;
      const x = lerp(
        shelfX + fraction(month) * shelfWidth,
        width * (mobile ? 0.5 : landscape ? 0.72 : 0.62),
        lift,
      );
      const y =
        lerp(
          shelfY - 1,
          height * (mobile ? 0.38 : 0.48) + bookHeight / 2,
          lift,
        ) -
        swing * height * 0.14;
      const rotation = swing * (d < 0.2 ? -7 : 6);
      const scale = lerp(mobile ? 0.34 : 0.42, 1, smooth(lift));
      volume.style.width = bookWidth + "px";
      volume.style.transform = `translate(${x - bookWidth / 2}px, ${y - bookHeight}px) rotate(${rotation}deg) scale(${scale})`;
      volume.style.zIndex = lift > 0.01 ? "5" : "2";
      if (book && leaf) {
        book.style.transform = `translateX(${-page * (1 - open)}px)`;
        leaf.style.transform = `rotateY(${-180 * open}deg)`;
      }
      spine.style.opacity = String(1 - clamp(lift * 1.8));
      const opacity = envelope(d, -0.2, 0.12, 0.42, 0.1);
      caption.style.opacity = String(opacity);
      caption.style.transform = `translateY(${(0.1 - d) * 40}px)`;
    });
    const active = clamp(position, 0, volumes.length - 1);
    const j = Math.floor(active);
    const current = volumes[j],
      next = volumes[j + 1] ?? current;
    const month = lerp(current.month, next.month, smooth(active - j));
    bead.style.left = fraction(month) * 100 + "%";
    const selected = volumes[Math.round(active)];
    months.forEach((el) => {
      const m = Number(el.dataset.month);
      el.classList.toggle(
        "selected",
        Math.abs(m - month) < 0.5 ||
          (month >= selected.first &&
            month <= selected.last &&
            m >= selected.first &&
            m <= selected.last),
      );
    });
    const number = String(Math.round(active) + 1).padStart(2, "0");
    if (count.textContent !== number) count.textContent = number;
  }

  function reset() {
    stage.style.removeProperty("--page");
    months.forEach((el) => el.classList.remove("selected"));
    volumes.forEach(({ volume, book, leaf, spine, caption }) => {
      for (const el of [volume, book, leaf, spine, caption])
        el?.removeAttribute("style");
    });
  }
  return { measure, draw, reset, count: volumes.length };
}

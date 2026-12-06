"use client";
import { useEffect, useRef, type ReactNode } from "react";

function progress(value: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t*t*(3-2*t);
}
export function InformationScene({ introduction, partners, print, advertising }: {
  introduction: ReactNode; partners: ReactNode; print: ReactNode; advertising: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chapter = root.current!;
    const story = chapter.querySelector<HTMLElement>(".story-chapter")!;
    const track = chapter.querySelector<HTMLElement>(".information-track")!;
    const panels = Array.from(track.querySelectorAll<HTMLElement>(".editorial-section"));
    const media = matchMedia("(min-width:900px) and (min-height:680px) and (prefers-reduced-motion:no-preference)");
    let height = 0, radius = 0, frame = 0;
    function measure() {
      height = document.documentElement.clientHeight;
      radius = Math.hypot(track.clientWidth/2,height/2)+4;
      track.toggleAttribute("data-sequence", media.matches && panels.every(panel => (panel.firstElementChild?.scrollHeight || 0) <= height+1));
      chapter.style.setProperty("--article-pin", Math.min(0,height-story.offsetHeight)+"px");
      draw();
    }
    function draw() {
      frame = 0;
      if (!track.hasAttribute("data-sequence")) {
        track.removeAttribute("style");
        panels.forEach(panel=>{panel.inert=false;});
        return;
      }
      const p = -track.getBoundingClientRect().top / height;
      const set = (name:string, value:number|string) => track.style.setProperty("--"+name,String(value));
      set("frame",50*(1-progress(p,.36,.94))+"%");
      set("printed",50*(1-progress(p,.48,1.05))+"%");
      set("aperture",radius*progress(p,2.33,2.90)+"px");
      set("advert",radius*progress(p,2.47,3.05)+"px");
      const local = (p-1.05)/1.15;
      set("separate",progress(local,.07,.62)); set("pullback",progress(local,.1,.68));
      set("tone",progress(local,.22,.78)*100+"%");
      set("left",progress(local,.45,.8)); set("right",progress(local,.54,.89));
      set("ad-title",progress(p,2.55,2.95)); set("ad-copy",progress(p,2.72,3.05));
      panels[0].inert=p>.48; panels[1].inert=local<.80 || p>2.47; panels[2].inert=p<2.95;
    }
    function queue(){if(!frame) frame=requestAnimationFrame(draw);}
    const observer = new ResizeObserver(measure);
    observer.observe(story);
    panels.forEach(panel=>{if(panel.firstElementChild) observer.observe(panel.firstElementChild);});
    window.addEventListener("resize",measure); window.addEventListener("scroll",queue,{passive:true});
    media.addEventListener("change",measure); measure();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("resize",measure);
      window.removeEventListener("scroll",queue); media.removeEventListener("change",measure); };
  }, []);
  return <div ref={root} className="editorial-chapters">
    <div className="story-chapter">{introduction}</div>
    <div className="information-track"><div className="information-stage">
      {partners}<div aria-hidden="true" className="frame-mat" />{print}<div aria-hidden="true" className="aperture-mat" />{advertising}
    </div></div>
  </div>;
}

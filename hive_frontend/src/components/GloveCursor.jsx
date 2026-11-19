import { useEffect, useRef } from "react";
import gloveCursor from "../assets/glove.png";

const DEFAULT_HOTSPOT = [14, 4];

const CLICKABLE =
  'a, button, summary, select, label[for], [role="button"], [role="tab"], [role="link"], input[type="checkbox"], input[type="radio"], input[type="submit"], input[type="button"], .cursor-pointer';

const NATIVE =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"], :disabled, .cursor-not-allowed';

export default function GloveCursor({
  size = 40,
  hotspot = DEFAULT_HOTSPOT,
  smoothing = 0.32, // 1 = no lag, 0.2 = floaty
}) {
  const ref = useRef(null);

  useEffect(() => {
    // Skip touch devices
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const el = ref.current;
    if (!el) return;

    const pos = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let raf;
    let shown = false;
    let pressed = false;
    let clickable = false;

    const render = () => {
      pos.x += (target.x - pos.x) * smoothing;
      pos.y += (target.y - pos.y) * smoothing;

      const scale = pressed ? 0.88 : clickable ? 1.08 : 1;
      el.style.transform = `translate3d(${pos.x - hotspot[0]}px, ${
        pos.y - hotspot[1]
      }px, 0) scale(${scale})`;

      raf = requestAnimationFrame(render);
    };

    const onMove = (e) => {
      target.x = e.clientX;
      target.y = e.clientY;

      if (!shown) {
        pos.x = target.x;
        pos.y = target.y;
        shown = true;
      }

      const t = e.target instanceof Element ? e.target : null;
      clickable = !!t?.closest(CLICKABLE);

      // Show native cursor over text fields / disabled controls
      el.style.opacity = t?.closest(NATIVE) ? "0" : "1";
    };

    const onDown = () => {
      pressed = true;
    };
    const onUp = () => {
      pressed = false;
    };
    const onLeave = () => {
      el.style.opacity = "0";
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.documentElement.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, [hotspot, smoothing]);

  return (
    <img
      ref={ref}
      src={gloveCursor}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: size,
        height: size,
        pointerEvents: "none",
        zIndex: 9999,
        opacity: 0,
        willChange: "transform",
        transformOrigin: `${hotspot[0]}px ${hotspot[1]}px`,
        transition: "opacity 120ms",
      }}
    />
  );
}

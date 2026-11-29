"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

type CountUpProps = {
  /**
   * Numeric target counts up from zero with a whole-number snap. A string is
   * treated as a placeholder (e.g. "[XX]"): its "X" digit slots fill in like
   * a counter — "0" → "[X]" → "[XX]" — so placeholder stats still read as
   * counting up from 0 before they are replaced with real figures.
   */
  value: number | string;
  /** Text after the figure, e.g. "+". Popped in once the count settles. */
  suffix?: string;
  className?: string;
  /** Total seconds for the count. */
  duration?: number;
};

/** "[XX]" at step 2 → "[XX]"; at step 1 → "[X]"; at step 0 → "0". */
function placeholderFrame(template: string, step: number): string {
  const first = template.indexOf("X");
  const last = template.lastIndexOf("X");
  if (first < 0) return step <= 0 ? "0" : template;
  const head = template.slice(0, first);
  const tail = template.slice(last + 1);
  return `${head}${"X".repeat(Math.max(step, 0))}${tail}`;
}

/**
 * Counts from zero to `value` the first time it enters the viewport, snapping
 * to whole numbers. The suffix stays hidden until the count finishes, then
 * springs in. Reduced motion shows the final figure and suffix immediately.
 *
 * The animated digits are aria-hidden with a static, complete label beside
 * them, so assistive tech reads the number once rather than on every tick.
 */
export function CountUp({ value, suffix, className, duration = 1.6 }: CountUpProps) {
  const rootRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const number = root.querySelector<HTMLElement>("[data-count-number]");
      const tail = root.querySelector<HTMLElement>("[data-count-suffix]");
      if (!number) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        number.textContent = String(value);
        if (tail) gsap.set(tail, { autoAlpha: suffix ? 1 : 0, scale: 1, clearProps: "transform" });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        number.textContent = "0";
        if (tail) gsap.set(tail, { autoAlpha: 0, scale: 0.4 });

        const isNumeric = typeof value === "number";
        const slots = isNumeric ? value : (String(value).match(/X/g) ?? []).length;
        const render = (current: number) => {
          number.textContent = isNumeric
            ? String(Math.round(current))
            : placeholderFrame(String(value), Math.round(current));
        };

        const counter = { current: 0 };
        const tween = gsap.to(counter, {
          current: slots,
          duration,
          ease: "power2.out",
          snap: { current: 1 },
          paused: true,
          onUpdate: () => render(counter.current),
          onComplete: () => {
            number.textContent = String(value);
            if (tail && suffix) {
              gsap.to(tail, { autoAlpha: 1, scale: 1, duration: 0.55, ease: "back.out(2.4)" });
            }
          },
        });

        const trigger = ScrollTrigger.create({
          trigger: root,
          start: "top 92%",
          once: true,
          onEnter: () => tween.play(),
        });

        return () => {
          trigger.kill();
          tween.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [value, suffix, duration] },
  );

  return (
    <span ref={rootRef} className={className}>
      <span className="sr-only">{`${value}${suffix ?? ""}`}</span>
      <span aria-hidden="true">
        <span data-count-number>{value}</span>
        {suffix && <span data-count-suffix className="inline-block">{suffix}</span>}
      </span>
    </span>
  );
}

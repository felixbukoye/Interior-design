"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { studioName } from "@/data/site";

/** Thin-stroke line icons, drawn as pure strokes so DrawSVG can trace them. */
function ApproachIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 56 56"
      className="approach-card__icon"
      data-approach-icon
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** A measuring ruler with a pencil laid across it. */
function IconRuler() {
  return (
    <ApproachIcon>
      <rect x="5" y="33" width="46" height="12" rx="2" />
      <path d="M14 45v-5M23 45v-7M32 45v-5M41 45v-7" />
      <path d="M15 29 37 11" />
      <path d="M37 11 42.5 9.5 41 15Z" />
      <path d="M21 25.5 24.5 29" />
    </ApproachIcon>
  );
}

/** Two interlinked rings. */
function IconRings() {
  return (
    <ApproachIcon>
      <circle cx="22" cy="28" r="12" />
      <circle cx="34" cy="28" r="12" />
    </ApproachIcon>
  );
}

/** An open ledger with ruled entries. */
function IconLedger() {
  return (
    <ApproachIcon>
      <path d="M28 14v27" />
      <path d="M28 15c-6-4-14-4-19-1v24c5-3 13-3 19 1" />
      <path d="M28 15c6-4 14-4 19-1v24c-5-3-13-3-19 1" />
      <path d="M14 21h8M14 27h7M34 21h8M35 27h7" />
    </ApproachIcon>
  );
}

/** Stacked stone and timber blocks. */
function IconBlocks() {
  return (
    <ApproachIcon>
      <rect x="8" y="30" width="40" height="15" rx="1.5" />
      <path d="M28 30v15" />
      <rect x="14" y="15" width="28" height="15" rx="1.5" />
      <path d="M30 15v15" />
      <path d="M17 22c3-2.5 6 2.5 9 0" />
    </ApproachIcon>
  );
}

const cards = [
  {
    title: "Design-led, detail-obsessed.",
    description: "Every material, joint and fixture is chosen deliberately.",
    icon: <IconRuler />,
  },
  {
    title: "One accountable team.",
    description: "Concept, procurement, joinery and installation under one roof.",
    icon: <IconRings />,
  },
  {
    title: "Transparent from day one.",
    description: "Clear timelines, honest budgets and regular updates.",
    icon: <IconLedger />,
  },
  {
    title: "Built to last.",
    description: "Quality materials and craftsmanship that age gracefully.",
    icon: <IconBlocks />,
  },
];

/** The faint architectural plan that draws itself behind the cards. */
function FloorPlan() {
  return (
    <svg
      viewBox="0 0 960 560"
      className="approach-plan"
      data-approach-plan
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {/* Outer walls */}
        <rect x="40" y="40" width="880" height="480" />
        <rect x="52" y="52" width="856" height="456" />
        {/* Interior partitions */}
        <path d="M420 52V280" />
        <path d="M432 52V280" />
        <path d="M432 280H908" />
        <path d="M432 292H908" />
        <path d="M52 366H420" />
        <path d="M52 378H420" />
        {/* Door swings */}
        <path d="M340 366A70 70 0 0 1 410 296" />
        <path d="M432 216A56 56 0 0 0 488 272" />
        {/* Windows */}
        <path d="M160 40V52M182 40V52" />
        <path d="M700 40V52M722 40V52" />
        <path d="M40 180H52M40 202H52" />
        {/* Fixtures */}
        <circle cx="236" cy="200" r="68" />
        <circle cx="236" cy="200" r="8" />
        <rect x="596" y="392" width="264" height="76" rx="10" />
        <rect x="560" y="92" width="300" height="58" rx="4" />
        {/* Dimension line */}
        <path d="M40 542H920" />
        <path d="M40 534V550M920 534V550" />
      </g>
    </svg>
  );
}

/**
 * The home "Our Approach" section: a centred invitation over espresso with
 * four dark process cards carrying thin-line icons. Cards rise in as their
 * icon strokes draw; on desktop a gold spotlight trails the cursor inside
 * each card while a faint floor plan draws itself behind everything.
 */
export function HomeApproach() {
  const rootRef = useRef<HTMLElement>(null);

  // Cards rise with a 0.12s stagger while each icon's strokes draw in.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-approach-card]", root);
      const track = root.querySelector<HTMLElement>("[data-approach-cards]");
      if (!track || cards.length === 0) return;
      const iconStrokes = cards.map((card) =>
        gsap.utils.toArray<SVGGeometryElement>("[data-approach-icon] > *", card),
      );
      const flat = iconStrokes.flat();

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(cards, { autoAlpha: 0 });
        gsap.to(cards, {
          autoAlpha: 1,
          duration: 0.7,
          stagger: 0.12,
          scrollTrigger: { trigger: track, start: "top 85%", once: true },
        });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(cards, { y: 48, autoAlpha: 0 });
        gsap.set(flat, { drawSVG: "0%" });
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: track, start: "top 85%", once: true },
          onComplete: () => {
            gsap.set(cards, { clearProps: "transform,opacity,visibility" });
            gsap.set(flat, { clearProps: "strokeDasharray,strokeDashoffset" });
          },
        });
        timeline.to(cards, { y: 0, autoAlpha: 1, duration: 1, ease: "soft", stagger: 0.12 }, 0);
        iconStrokes.forEach((strokes, i) => {
          timeline.to(
            strokes,
            { drawSVG: "100%", duration: 0.8, ease: "power1.inOut" },
            i * 0.12 + 0.1,
          );
        });
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // Spotlight hover: a gold glow follows the cursor inside the card while
  // its icon redraws once. Fine pointers above 768px only.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-approach-card]", root);
      if (cards.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const cleanups = cards.map((card) => {
            const strokes = gsap.utils.toArray<SVGGeometryElement>("[data-approach-icon] > *", card);
            const setX = gsap.quickSetter(card, "--spot-x", "px");
            const setY = gsap.quickSetter(card, "--spot-y", "px");

            const onMove = (event: PointerEvent) => {
              const rect = card.getBoundingClientRect();
              setX?.(event.clientX - rect.left);
              setY?.(event.clientY - rect.top);
            };
            const onEnter = () => {
              gsap.fromTo(
                strokes,
                { drawSVG: "0%" },
                {
                  drawSVG: "100%",
                  duration: 0.9,
                  ease: "power1.inOut",
                  stagger: 0.05,
                  overwrite: true,
                },
              );
            };

            card.addEventListener("pointermove", onMove);
            card.addEventListener("pointerenter", onEnter);
            return () => {
              card.removeEventListener("pointermove", onMove);
              card.removeEventListener("pointerenter", onEnter);
            };
          });

          return () => {
            cleanups.forEach((cleanup) => cleanup());
          };
        },
      );

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // The floor plan in the background draws itself with the scroll.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const plan = root.querySelector<SVGElement>("[data-approach-plan]");
      if (!plan) return;
      const strokes = gsap.utils.toArray<SVGGeometryElement>("rect, path, circle", plan);
      if (strokes.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(strokes, { drawSVG: "0%" });
        gsap.to(strokes, {
          drawSVG: "100%",
          ease: "none",
          stagger: 0.03,
          scrollTrigger: {
            trigger: root,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });

        return () => {
          gsap.set(strokes, { clearProps: "strokeDasharray,strokeDashoffset" });
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      className="home-approach tone-espresso section"
      aria-labelledby="home-approach-heading"
      data-home-approach
    >
      <FloorPlan />
      <div className="shell">
        {/* Centred invitation: eyebrow over the headline. */}
        <div className="home-approach__head">
          <p className="eyebrow home-approach__eyebrow" data-approach-eyebrow>
            Our approach
          </p>
          <h2 id="home-approach-heading" className="home-approach__title" data-approach-title>
            Why clients choose {studioName}
          </h2>
        </div>

        {/* Four process cards with thin-line icons. */}
        <div className="home-approach__cards" data-approach-cards>
          {cards.map((card) => (
            <article className="approach-card" data-approach-card key={card.title}>
              <div className="approach-card__glow" aria-hidden="true" />
              {card.icon}
              <h3 className="approach-card__title" data-approach-name>
                {card.title}
              </h3>
              <p className="approach-card__desc" data-approach-desc>
                {card.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

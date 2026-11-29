"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { images } from "@/data/images";
import type { SiteImage } from "@/data/images";
import { serviceGroups } from "@/data/navigation";
import { gsap, useGSAP } from "@/lib/gsap";
import { Draggable } from "@/lib/gsap-advanced";
import { ArrowIcon } from "@/components/ui/ArrowIcon";
import { ButtonLink } from "@/components/ui/ButtonLink";

const ALL_SERVICES_HREF = "/services";

/**
 * One discipline per service group: the card copy, the photograph and the
 * category's first subpage (where both the card and the index word lead).
 */
const disciplineDetails: Record<
  string,
  { description: string; image: SiteImage }
> = {
  Residential: {
    description:
      "Homes designed around your life, from a single room to a complete transformation.",
    image: images.projectIvoryLiving,
  },
  Commercial: {
    description:
      "Workspaces and showrooms that strengthen your brand and support your people.",
    image: images.projectStudio,
  },
  Hospitality: {
    description:
      "Restaurants, cafés and hotels designed to create atmosphere and drive return visits.",
    image: images.projectBedroom,
  },
  Specialist: {
    description:
      "Bespoke furniture, lighting, art and turnkey delivery to complete the vision.",
    image: images.detailLighting,
  },
};

const disciplines = serviceGroups.map((group) => ({
  name: group.label,
  href: group.links[0].href,
  count: group.links.length,
  ...disciplineDetails[group.label],
}));

/**
 * The home services overview: a dark header row with the "All Services"
 * call to action, four image cards with cream label bars, and an oversized
 * discipline index whose words drift on scroll and summon cursor-following
 * photo previews.
 *
 * The server renders the finished layout; motion only animates transforms,
 * opacity and clip-paths. Reduced-motion users get the section with fades
 * only, and below 768px the cards become a draggable carousel while the
 * index stays static.
 */
export function HomeServices() {
  const rootRef = useRef<HTMLElement>(null);

  // Cards arrive with a clip-path reveal growing from the bottom edge while
  // their images settle from 1.25 to 1, staggered 0.12s apart.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-services-card]", root);
      const imagesIn = gsap.utils.toArray<HTMLElement>("[data-services-media] img", root);
      const track = root.querySelector<HTMLElement>("[data-services-cards]");
      if (!track || cards.length === 0) return;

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
        // Pre-set so every card waits behind its clip before the reveal.
        // The images also need their CSS transform transition off while
        // GSAP owns the transform.
        gsap.set(cards, { clipPath: "inset(100% 0 0 0 round 6px)" });
        gsap.set(imagesIn, { scale: 1.25, transition: "none" });
        gsap
          .timeline({
            scrollTrigger: { trigger: track, start: "top 85%", once: true },
            onComplete: () => {
              // Hand transforms back to CSS so hover can zoom the images.
              gsap.set(cards, { clearProps: "clipPath" });
              gsap.set(imagesIn, { clearProps: "transform,transition" });
            },
          })
          .to(cards, { clipPath: "inset(0% 0 0 0 round 6px)", duration: 1.1, ease: "soft", stagger: 0.12 }, 0)
          .to(imagesIn, { scale: 1, duration: 1.35, ease: "soft", stagger: 0.12 }, 0);
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // A quiet 3D tilt: the card leans toward the cursor, max 4 degrees.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-services-card]", root);
      if (cards.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const cleanups = cards.map((card) => {
            const rotateX = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3" });
            const rotateY = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3" });
            const reset = () => {
              rotateX(0);
              rotateY(0);
            };
            const onMove = (event: PointerEvent) => {
              const rect = card.getBoundingClientRect();
              const x = (event.clientX - rect.left) / rect.width - 0.5;
              const y = (event.clientY - rect.top) / rect.height - 0.5;
              rotateX(-y * 8); // ±4 degrees at the edges
              rotateY(x * 8);
            };
            card.addEventListener("pointerenter", onMove);
            card.addEventListener("pointermove", onMove);
            card.addEventListener("pointerleave", reset);
            return () => {
              card.removeEventListener("pointerenter", onMove);
              card.removeEventListener("pointermove", onMove);
              card.removeEventListener("pointerleave", reset);
            };
          });

          return () => {
            cleanups.forEach((cleanup) => cleanup());
            gsap.set(cards, { clearProps: "transform" });
          };
        },
      );

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // On small screens the cards become a draggable carousel with a peek of
  // the next card; native scrolling keeps touch, keyboard and trackpad working.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const track = root.querySelector<HTMLElement>("[data-services-cards]");
      if (!track) return;

      const mm = gsap.matchMedia();

      mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
        const [draggable] = Draggable.create(track, {
          type: "x",
          inertia: false,
          edgeResistance: 0.85,
          dragResistance: 0.1,
          allowNativeTouchScrolling: true,
          cursor: "grab",
          activeCursor: "grabbing",
        });

        return () => {
          draggable?.kill();
          gsap.set(track, { clearProps: "transform" });
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // The discipline index: words drift horizontally in alternating
  // directions as the section crosses the viewport.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const index = root.querySelector<HTMLElement>("[data-services-index]");
      const words = gsap.utils.toArray<HTMLElement>("[data-services-word]", root);
      if (!index || words.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        words.forEach((word, i) => {
          const direction = i % 2 === 0 ? 1 : -1;
          gsap.set(word, { xPercent: direction * 6 });
          gsap.to(word, {
            xPercent: -direction * 6,
            ease: "none",
            scrollTrigger: {
              trigger: index,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
              invalidateOnRefresh: true,
            },
          });
        });
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // A 240x300 photo preview trails the cursor over the index words,
  // easing after the pointer and swapping to each discipline's photo.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const index = root.querySelector<HTMLElement>("[data-services-index]");
      const preview = root.querySelector<HTMLElement>("[data-services-preview]");
      const shots = gsap.utils.toArray<HTMLElement>("[data-services-preview-img]", root);
      const words = gsap.utils.toArray<HTMLElement>("[data-services-word]", root);
      if (!index || !preview || shots.length === 0 || words.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const xTo = gsap.quickTo(preview, "x", { duration: 0.5, ease: "power3" });
          const yTo = gsap.quickTo(preview, "y", { duration: 0.5, ease: "power3" });

          const onMove = (event: PointerEvent) => {
            xTo(event.clientX + 32);
            yTo(
              Math.min(
                Math.max(event.clientY - 150, 16),
                window.innerHeight - 316,
              ),
            );
          };

          const show = (active: number) => {
            shots.forEach((shot, i) => {
              gsap.to(shot, { autoAlpha: i === active ? 1 : 0, duration: 0.35, ease: "power2.out" });
            });
            gsap.to(preview, { autoAlpha: 1, duration: 0.3, ease: "power2.out" });
          };

          const hide = () => {
            gsap.to(preview, { autoAlpha: 0, duration: 0.25, ease: "power2.out" });
          };

          index.addEventListener("pointermove", onMove);
          index.addEventListener("pointerleave", hide);
          const wordCleanups = words.map((word, i) => {
            const onEnter = () => show(i);
            word.addEventListener("pointerenter", onEnter);
            return () => word.removeEventListener("pointerenter", onEnter);
          });

          return () => {
            index.removeEventListener("pointermove", onMove);
            index.removeEventListener("pointerleave", hide);
            wordCleanups.forEach((cleanup) => cleanup());
            gsap.set(preview, { clearProps: "transform,opacity,visibility" });
            gsap.set(shots, { clearProps: "opacity,visibility" });
          };
        },
      );

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      className="home-services tone-espresso section"
      aria-labelledby="home-services-heading"
      data-home-services
    >
      <div className="shell">
        {/* Header row: title and subheadline left, gold button on the
            headline's baseline to the right. */}
        <div className="home-services__head">
          <div>
            <h2 id="home-services-heading" className="home-services__title" data-services-title>
              What we do
            </h2>
            <p className="home-services__sub" data-services-sub>
              Four disciplines. One standard of excellence.
            </p>
          </div>
          <ButtonLink href={ALL_SERVICES_HREF} className="home-services__all">
            All Services
          </ButtonLink>
        </div>

        {/* Four portrait cards; on small screens this row is the drag track. */}
        <div className="home-services__cards" data-services-cards>
          {disciplines.map((discipline) => (
            <article className="svc-card" data-services-card key={discipline.name}>
              <div className="svc-card__media" data-services-media>
                <Image
                  src={discipline.image.src}
                  alt={discipline.image.alt}
                  fill
                  sizes="(min-width: 768px) 25vw, 78vw"
                  loading="eager"
                  style={{ objectFit: "cover" }}
                />
              </div>
              <div className="svc-card__veil" data-services-veil aria-hidden="true" />
              <div className="svc-card__reveal" data-services-reveal>
                <p className="svc-card__desc" data-services-desc>
                  {discipline.description}
                </p>
                <Link href={discipline.href} className="svc-card__explore" data-services-explore>
                  Explore {discipline.name}
                </Link>
              </div>
              <div className="svc-card__label" data-services-label>
                <span className="svc-card__name">{discipline.name}</span>
                <span className="circle-arrow svc-card__arrow" data-services-arrow aria-hidden="true">
                  <ArrowIcon />
                </span>
              </div>
            </article>
          ))}
        </div>

        {/* Oversized discipline index: each word leads to the category's
            first subpage and carries its subpage count. */}
        <div className="svc-index" data-services-index>
          {disciplines.map((discipline) => (
            <Link
              key={discipline.name}
              href={discipline.href}
              className="svc-index__word"
              data-services-word
            >
              {discipline.name}
              <sup className="svc-index__count" data-services-count>
                {discipline.count}
              </sup>
            </Link>
          ))}
        </div>
      </div>

      {/* Cursor-following photo preview for the index (desktop pointers). */}
      <div className="svc-index__preview" data-services-preview aria-hidden="true">
        {disciplines.map((discipline) => (
          <Image
            key={discipline.name}
            src={discipline.image.src}
            alt=""
            width={240}
            height={300}
            data-services-preview-img={discipline.name}
          />
        ))}
      </div>
    </section>
  );
}

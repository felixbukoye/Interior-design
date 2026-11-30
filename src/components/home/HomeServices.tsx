"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { images } from "@/data/images";
import type { SiteImage } from "@/data/images";
import { serviceGroups } from "@/data/navigation";
import { gsap, useGSAP } from "@/lib/gsap";
import { ArrowIcon } from "@/components/ui/ArrowIcon";
import { ButtonLink } from "@/components/ui/ButtonLink";

const ALL_SERVICES_HREF = "/services";

/**
 * One discipline per service group: the photograph and the category's
 * first subpage (where both the card and the index word lead).
 */
const disciplineDetails: Record<string, { image: SiteImage }> = {
  Residential: {
    image: images.projectIvoryLiving,
  },
  Commercial: {
    image: images.projectStudio,
  },
  Hospitality: {
    image: images.projectBedroom,
  },
  Specialist: {
    image: images.detailLighting,
  },
};

const disciplines = serviceGroups.map((group) => ({
  name: group.label,
  href: group.links[0].href,
  ...disciplineDetails[group.label],
}));

/**
 * The home services overview: a dark header row with the "All Services"
 * call to action, four image cards with cream label bars, and an oversized
 * discipline index whose words drift on scroll and summon cursor-following
 * photo previews.
 *
 * The server renders the finished layout; motion only animates transforms
 * and opacity. Reduced-motion users get the section with fades only, and
 * below 768px the cards snap horizontally while the index auto-scrolls.
 */
export function HomeServices() {
  const rootRef = useRef<HTMLElement>(null);

  // Cards slide down from above and fade in, staggered almost imperceptibly.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-services-card]", root);
      const track = root.querySelector<HTMLElement>("[data-services-cards]");
      if (!track || cards.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(cards, { autoAlpha: 0 });
        gsap.to(cards, {
          autoAlpha: 1,
          duration: 0.6,
          stagger: 0.05,
          scrollTrigger: { trigger: track, start: "top 85%", once: true },
        });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(cards, { y: -56, autoAlpha: 0 });
        gsap
          .timeline({
            scrollTrigger: { trigger: track, start: "top 85%", once: true },
            onComplete: () => {
              // Hand transforms back to CSS so hover can tilt the cards.
              gsap.set(cards, { clearProps: "transform,opacity,visibility" });
            },
          })
          .to(cards, { y: 0, autoAlpha: 1, duration: 0.7, ease: "soft", stagger: 0.05 }, 0);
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

  // Below 768px the cards snap horizontally with native scrolling, so
  // touch, keyboard and trackpad all work without a drag layer.
  // (No JavaScript needed: see .home-services__cards in globals.css.)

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
            gsap.to(preview, { autoAlpha: 0, duration: 0.2, ease: "power2.out", overwrite: "auto" });
          };

          // Boundary events alone cannot be trusted here: scrolling moves
          // the section out from under a stationary pointer without firing
          // pointerleave, which left the photo stuck on screen. Dismissing
          // on any scroll or wheel closes that hole.
          index.addEventListener("pointermove", onMove);
          index.addEventListener("pointerleave", hide);
          window.addEventListener("scroll", hide, { passive: true });
          window.addEventListener("wheel", hide, { passive: true });
          window.addEventListener("touchmove", hide, { passive: true });
          const wordCleanups = words.map((word, i) => {
            const onEnter = () => show(i);
            word.addEventListener("pointerenter", onEnter);
            return () => word.removeEventListener("pointerenter", onEnter);
          });

          return () => {
            index.removeEventListener("pointermove", onMove);
            index.removeEventListener("pointerleave", hide);
            window.removeEventListener("scroll", hide);
            window.removeEventListener("wheel", hide);
            window.removeEventListener("touchmove", hide);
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

        {/* Four portrait cards; on small screens the row snap-scrolls. */}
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
            first subpage. On mobile the row loops via a CSS marquee. */}
        <div className="svc-index" data-services-index>
          <div className="svc-index__row">
            {disciplines.map((discipline, index) => (
              <Link
                key={discipline.name}
                href={discipline.href}
                className="svc-index__word"
                data-services-word
              >
                {discipline.name}
                <sup className="svc-index__count" data-services-count>
                  {String(index + 1).padStart(2, "0")}
                </sup>
              </Link>
            ))}
            {disciplines.map((discipline, index) => (
              <span
                key={`${discipline.name}-duplicate`}
                className="svc-index__word svc-index__word--duplicate"
                aria-hidden="true"
              >
                {discipline.name}
                <sup className="svc-index__count" data-services-count>
                  {String(index + 1).padStart(2, "0")}
                </sup>
              </span>
            ))}
          </div>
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

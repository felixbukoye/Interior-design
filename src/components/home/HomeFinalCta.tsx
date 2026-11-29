"use client";

import { useRef } from "react";
import Image from "next/image";
import { images } from "@/data/images";
import { site } from "@/data/site";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { ButtonLink } from "@/components/ui/ButtonLink";

/**
 * The closing banner above the footer: copy and a contact line on the left,
 * a photograph with an angled cut on the right that bleeds to the viewport
 * edge. The server renders the finished section; motion only adds the word
 * reveal, the clip-path photo entrance, the scrubbed parallax and the
 * button's pulse — CSS keeps the resting layout identical, and every
 * animation is skipped for reduced-motion users.
 */
export function HomeFinalCta() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const title = root.querySelector<HTMLHeadingElement>("[data-cta-title]");
      const fades = gsap.utils.toArray<HTMLElement>("[data-cta-fade]", root);
      const clip = root.querySelector<HTMLElement>("[data-cta-clip]");
      const parallax = root.querySelector<HTMLElement>("[data-cta-parallax]");
      if (!title || !clip || !parallax) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set([...fades, title], { clearProps: "transform,opacity,visibility" });
        gsap.set(clip, { clearProps: "clipPath" });
        gsap.set(parallax, { clearProps: "transform" });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
        const finalClip = isDesktop
          ? "polygon(12% 0, 100% 0, 100% 100%, 0 100%)"
          : "polygon(0 0, 100% 0, 100% 88%, 0 100%)";
        // Zero-width sliver at the right edge: the angle sweeps in from the right.
        const hiddenClip = "polygon(100% 0, 100% 0, 100% 100%, 100% 100%)";

        gsap.set(fades, { autoAlpha: 0, y: 28 });
        gsap.set(clip, { clipPath: hiddenClip });
        gsap.set(parallax, { scale: 1.2 });

        const split = SplitText.create(title, {
          type: "words",
          mask: "words",
          wordsClass: "split-word",
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.words, {
              yPercent: 115,
              duration: 0.95,
              ease: "soft",
              stagger: 0.055,
              scrollTrigger: { trigger: root, start: "top 78%", once: true },
            });
          },
        });

        const entrance = gsap.timeline({
          scrollTrigger: { trigger: root, start: "top 78%", once: true },
          defaults: { ease: "soft" },
          onComplete: () => {
            gsap.set(fades, { clearProps: "transform,opacity,visibility" });
          },
        });

        entrance
          .to(fades, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.14 }, 0.3)
          .to(clip, { clipPath: finalClip, duration: 1.15, ease: "luxe" }, 0.1)
          .to(parallax, { scale: 1, duration: 1.35 }, 0.1);

        // Gentle scrubbed parallax once revealed.
        gsap.fromTo(
          parallax,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: "none",
            scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.6 },
          },
        );

        return () => split.revert();
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      aria-labelledby="home-final-cta-heading"
      data-tone="espresso"
      className="final-cta tone-espresso"
    >
      <div className="final-cta__grid">
        <div className="final-cta__copy">
          <h2 id="home-final-cta-heading" className="final-cta__title" data-cta-title>
            Ready to create a space you love?
          </h2>

          <p className="final-cta__body" data-cta-fade>
            Tell us about your project. We will respond within one business day to arrange a
            complimentary consultation.
          </p>

          <div className="final-cta__action" data-cta-fade>
            <span className="final-cta__pulse">
              <ButtonLink href="/contact" variant="gold" className="h-14 px-9 text-[16px]">
                Start Your Project
              </ButtonLink>
            </span>
          </div>

          <a className="final-cta__phone" href={site.phoneHref} data-cta-fade>
            <svg
              className="final-cta__phone-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 11.9a16 16 0 0 0 6 6l3.25-1.27a2 2 0 0 1 2.11.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>Call us: {site.phone}</span>
          </a>
        </div>

        <div className="final-cta__media">
          <div className="final-cta__media-frame" data-cta-clip>
            <div className="final-cta__parallax" data-cta-parallax>
              <Image
                src={images.ctaLovedSpace.src}
                alt={images.ctaLovedSpace.alt}
                fill
                sizes="(min-width: 1024px) 46vw, 100vw"
                style={{ objectFit: "cover", objectPosition: "center 38%" }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Hairline gold rule separating the banner from the footer. */}
      <div className="final-cta__rule" aria-hidden="true" />
    </section>
  );
}

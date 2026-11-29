"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { images } from "@/data/images";
import { site } from "@/data/site";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { CountUp } from "@/components/motion/CountUp";
import { ParallaxImage } from "@/components/motion/ParallaxImage";
import { ArrowIcon } from "@/components/ui/ArrowIcon";

const HREF = "/studio/about";
const LABEL = "Discover our approach";

/**
 * The home introduction: an editorial headline with inline photo pills, over
 * a bento grid of rounded modules — an image card with a notched corner, a
 * cream-deep text card, and two stat cards.
 *
 * The server renders the final layout; motion only animates transforms,
 * opacity, clip-path, width and digits, so reserved space never changes.
 * Reduced-motion users get the finished section with fades only.
 */
export function HomeIntro() {
  const rootRef = useRef<HTMLElement>(null);

  // Headline: words rise out of their masks while the inline photo pills
  // unfurl from width 0 to 1.7em with a luxe ease.
  useGSAP(
    () => {
      const root = rootRef.current;
      const headline = root?.querySelector<HTMLElement>("[data-intro-headline]");
      const pills = gsap.utils.toArray<HTMLElement>("[data-intro-pill]", root);
      const pillImages = pills.map((pill) => pill.querySelector<HTMLElement>("img")).filter(Boolean) as HTMLElement[];
      if (!headline || pills.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        // No pill expansion and no word travel: the finished headline stands.
        gsap.set(pills, { width: "1.7em" });
        gsap.set(pillImages, { scale: 1 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(pills, { width: 0, transition: "none" });
        gsap.set(pillImages, { scale: 1.4 });

        let revealed = false;
        const split = SplitText.create(headline, {
          type: "words",
          mask: "words",
          wordsClass: "split-word",
          autoSplit: true,
          onSplit(self) {
            // Re-measure on resize without replaying an already-seen reveal.
            if (revealed) return;
            // Pre-set the travel so every word waits behind its mask
            // instead of only the first one.
            gsap.set(self.words, { yPercent: 115 });
            return gsap
              .timeline({
                scrollTrigger: { trigger: headline, start: "top 88%", once: true },
                onComplete: () => {
                  revealed = true;
                  // Hand the width and image transforms back to CSS so hover
                  // can expand the pills and shift their images.
                  gsap.set(pills, { clearProps: "width,transition" });
                  gsap.set(pillImages, { clearProps: "transform" });
                },
              })
              .to(self.words, { yPercent: 0, duration: 1.05, ease: "soft", stagger: 0.06 }, 0)
              .to(pills, { width: "1.7em", duration: 1.1, ease: "luxe", stagger: 0.12 }, 0.25)
              .to(pillImages, { scale: 1, duration: 1.4, ease: "soft", stagger: 0.12 }, 0.25);
          },
        });

        return () => split.revert();
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // Paragraph 1 fills word by word as the text card crosses the viewport.
  useGSAP(
    () => {
      const root = rootRef.current;
      const p1 = root?.querySelector<HTMLElement>("[data-intro-p1]");
      const card = root?.querySelector<HTMLElement>("[data-intro-card-b]");
      if (!p1 || !card) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = SplitText.create(p1, {
          type: "words",
          wordsClass: "split-word",
          autoSplit: true,
          onSplit(self) {
            // Pre-dim every word so the scrub fills 0.2 → 1 word by word.
            gsap.set(self.words, { opacity: 0.2 });
            return gsap.to(self.words, {
              opacity: 1,
              ease: "none",
              stagger: 0.06,
              scrollTrigger: {
                trigger: card,
                start: "top 80%",
                end: "bottom 55%",
                scrub: true,
                invalidateOnRefresh: true,
              },
            });
          },
        });

        return () => split.revert();
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // Bento cards: scale and fade in over a rounded clip-path reveal, staggered
  // 0.1s, each card arriving from its own direction.
  useGSAP(
    () => {
      const root = rootRef.current;
      const bento = root?.querySelector<HTMLElement>("[data-intro-bento]");
      const cards = gsap.utils.toArray<HTMLElement>("[data-intro-card]", root);
      const clips = gsap.utils.toArray<HTMLElement>("[data-intro-clip]", root);
      if (!bento || cards.length === 0) return;

      const entrances = [
        { x: -44, y: 0, clipPath: "inset(0% 100% 0% 0% round 28px)" }, // A from the left
        { x: 0, y: -44, clipPath: "inset(0% 0% 100% 0% round 28px)" }, // B from the top
        { x: 0, y: 44, clipPath: "inset(100% 0% 0% 0% round 28px)" }, // C from the bottom
        { x: 0, y: 44, clipPath: "inset(100% 0% 0% 0% round 28px)" }, // D from the bottom
      ];
      const finalClip = "inset(0% 0% 0% 0% round 28px)";

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        // Fade only.
        gsap.fromTo(
          cards,
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            duration: 0.5,
            stagger: 0.1,
            scrollTrigger: { trigger: bento, start: "top 85%", once: true },
          },
        );
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: bento, start: "top 85%", once: true },
          onComplete: () => {
            // Transforms return to CSS so hover can lift the cards.
            gsap.set(cards, { clearProps: "transform" });
            gsap.set(clips, { clearProps: "clipPath" });
          },
        });

        cards.forEach((card, index) => {
          const entrance = entrances[index % entrances.length];
          const at = index * 0.1;
          timeline.fromTo(
            card,
            { autoAlpha: 0, scale: 0.92, x: entrance.x, y: entrance.y },
            { autoAlpha: 1, scale: 1, x: 0, y: 0, duration: 1, ease: "soft" },
            at,
          );
          if (clips[index]) {
            timeline.fromTo(
              clips[index],
              { clipPath: entrance.clipPath },
              { clipPath: finalClip, duration: 1, ease: "soft" },
              at,
            );
          }
        });
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // The notch button spins like a slow dial, speeds up on hover…
  useGSAP(
    () => {
      const root = rootRef.current;
      const notch = root?.querySelector<HTMLElement>("[data-intro-notch]");
      const disc = root?.querySelector<HTMLElement>("[data-intro-notch-disc]");
      if (!notch || !disc) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const spin = gsap.to(disc, { rotation: 360, duration: 16, repeat: -1, ease: "none" });
        const speedUp = () => gsap.to(spin, { timeScale: 3.4, duration: 0.6, ease: "power2.out" });
        const slowDown = () => gsap.to(spin, { timeScale: 1, duration: 1, ease: "power2.out" });
        notch.addEventListener("pointerenter", speedUp);
        notch.addEventListener("pointerleave", slowDown);
        return () => {
          notch.removeEventListener("pointerenter", speedUp);
          notch.removeEventListener("pointerleave", slowDown);
          spin.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // …and the stat cards track the cursor with a soft radial highlight.
  useGSAP(
    () => {
      const root = rootRef.current;
      const glows = gsap.utils.toArray<HTMLElement>("[data-intro-glow]", root);
      if (glows.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const cleanups = glows.map((glow) => {
          const card = glow.closest<HTMLElement>("[data-intro-card]");
          if (!card) return () => {};
          const move = (event: PointerEvent) => {
            const rect = card.getBoundingClientRect();
            glow.style.setProperty("--mx", `${event.clientX - rect.left}px`);
            glow.style.setProperty("--my", `${event.clientY - rect.top}px`);
          };
          const reset = () => {
            glow.style.setProperty("--mx", "50%");
            glow.style.setProperty("--my", "50%");
          };
          card.addEventListener("pointermove", move);
          card.addEventListener("pointerleave", reset);
          return () => {
            card.removeEventListener("pointermove", move);
            card.removeEventListener("pointerleave", reset);
          };
        });
        return () => cleanups.forEach((cleanup) => cleanup());
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  const [statOne, statTwo] = site.stats;

  return (
    <section ref={rootRef} className="home-intro section" aria-labelledby="home-intro-heading" data-home-intro>
      <div className="shell">
        {/* Eyebrow: muted caps with a hairline out to each container edge. */}
        <p className="home-intro__eyebrow">
          <span className="home-intro__hairline" aria-hidden="true" />
          <span>Welcome to {site.name}</span>
          <span className="home-intro__hairline" aria-hidden="true" />
        </p>

        {/* Two authored lines: ink above, gold below, photo pills inline. */}
        <h2 id="home-intro-heading" className="home-intro__headline" data-intro-headline>
          <span className="home-intro__line">
            Design{" "}
            <span className="home-intro__pill" data-intro-pill aria-hidden="true">
              <Image
                src={images.detailJoinery.src}
                alt=""
                width={420}
                height={200}
                sizes="210px"
                style={{ objectFit: "cover" }}
              />
            </span>{" "}
            with intention.{" "}
          </span>
          <span className="home-intro__line home-intro__line--gold">
            Live{" "}
            <span className="home-intro__pill" data-intro-pill aria-hidden="true">
              <Image
                src={images.projectLounge.src}
                alt=""
                width={420}
                height={200}
                sizes="210px"
                style={{ objectFit: "cover" }}
              />
            </span>{" "}
            with ease.
          </span>
        </h2>

        <div className="home-intro__bento" data-intro-bento>
          {/* A — image card: notched bottom-right corner, spinning dial tucked
              into the notch, and a small pill label on a cream blur. */}
          <div
            className="home-intro__card home-intro__card--image"
            data-intro-card
            data-cursor="Discover"
          >
            <Link href={HREF} className="home-intro__notch" data-intro-notch>
              <span className="sr-only">{LABEL}</span>
              <span className="home-intro__notch-disc" data-intro-notch-disc aria-hidden="true">
                <ArrowIcon />
              </span>
            </Link>
            <div className="home-intro__card-clip" data-intro-clip>
              <ParallaxImage
                image={images.introDiningRoom}
                frameClassName="home-intro__image-frame"
                sizes="(min-width: 1024px) 30vw, 92vw"
                priority
                strength={1}
                shift={8}
                scaleFrom={1.15}
              />
              <p className="home-intro__image-label">{LABEL}</p>
            </div>
          </div>

          {/* B — text card: the long paragraph left, support copy and the ink
              pill button right (below on smaller screens). */}
          <div className="home-intro__card home-intro__card--text" data-intro-card data-intro-card-b>
            <div className="home-intro__card-clip" data-intro-clip>
              <div className="home-intro__text-grid">
                <p className="home-intro__p1" data-intro-p1>
                  Great interiors are not about more. They are about the right
                  things, placed with care. We combine clean modern lines,
                  natural materials and thoughtful lighting to create spaces
                  that feel calm, look timeless and work for the way you
                  actually live.
                </p>
                <div className="home-intro__text-side">
                  <p className="home-intro__p2">
                    From the first sketch to the final styling, we handle every
                    detail so you can enjoy the result without the stress of the
                    process.
                  </p>
                  <Link href={HREF} className="home-intro__pill-btn">
                    <span>{LABEL}</span>
                    <span className="home-intro__pill-btn-circle" aria-hidden="true">
                      <ArrowIcon />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* C — gold stat card. */}
          <div className="home-intro__card home-intro__stat home-intro__stat--gold" data-intro-card>
            <div className="home-intro__card-clip" data-intro-clip>
              <div className="home-intro__stat-glow" data-intro-glow aria-hidden="true" />
              <p className="home-intro__stat-value">
                <CountUp value={statOne.value} suffix={statOne.suffix} />
              </p>
              <p className="home-intro__stat-label">{statOne.label}</p>
            </div>
          </div>

          {/* D — espresso stat card. */}
          <div className="home-intro__card home-intro__stat home-intro__stat--espresso" data-intro-card>
            <div className="home-intro__card-clip" data-intro-clip>
              <div className="home-intro__stat-glow" data-intro-glow aria-hidden="true" />
              <p className="home-intro__stat-value">
                <CountUp value={statTwo.value} />
              </p>
              <p className="home-intro__stat-label">{statTwo.label}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

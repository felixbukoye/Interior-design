"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { journalPosts } from "@/data/journal";
import { images } from "@/data/images";
import { site } from "@/data/site";
import { gsap, useGSAP } from "@/lib/gsap";
import { ArrowIcon } from "@/components/ui/ArrowIcon";
import { ButtonLink } from "@/components/ui/ButtonLink";

const ALL_POSTS_HREF = "/journal";

/**
 * The journal teaser: a cream header row with the "Read the Journal" call to
 * action, one large lead card beside two stacked horizontal cards. Cards rise
 * in with their photographs clipping open, parallax gently on scroll, lift on
 * hover with a gold underline and a rotating arrow, and a gold "Read" disc
 * trails the cursor over them on fine pointers.
 */
export function HomeJournal() {
  const rootRef = useRef<HTMLElement>(null);

  // Cards rise into place while their photographs clip open, staggered
  // 0.12s apart.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-journal-card]", root);
      const medias = gsap.utils.toArray<HTMLElement>("[data-journal-media]", root);
      const grid = root.querySelector<HTMLElement>("[data-journal-grid]");
      if (!grid || cards.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(cards, { autoAlpha: 0 });
        gsap.to(cards, {
          autoAlpha: 1,
          duration: 0.7,
          stagger: 0.12,
          scrollTrigger: { trigger: grid, start: "top 85%", once: true },
        });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Keep the CSS hover transition off the GSAP entrance transform.
        gsap.set(cards, { transition: "none", y: 56, autoAlpha: 0 });
        gsap.set(medias, { clipPath: "inset(100% 0 0 0)" });
        gsap
          .timeline({
            scrollTrigger: { trigger: grid, start: "top 85%", once: true },
            onComplete: () => {
              gsap.set(cards, { clearProps: "transform,opacity,visibility,transition" });
              gsap.set(medias, { clearProps: "clipPath" });
            },
          })
          .to(cards, { y: 0, autoAlpha: 1, duration: 1, ease: "soft", stagger: 0.12 }, 0)
          .to(medias, { clipPath: "inset(0% 0 0 0)", duration: 1.15, ease: "soft", stagger: 0.12 }, 0);
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // Each photograph parallaxes inside its mask on scroll; the columns catch
  // up at different speeds.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const photos = gsap.utils.toArray<HTMLElement>("[data-journal-zoom] img", root);
      if (photos.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const scrubs = [0.5, 1, 1.5];
        photos.forEach((photo, i) => {
          gsap.fromTo(
            photo,
            { yPercent: -8 },
            {
              yPercent: 8,
              ease: "none",
              scrollTrigger: {
                trigger: photo.closest("[data-journal-card]"),
                start: "top bottom",
                end: "bottom top",
                scrub: scrubs[i % scrubs.length],
                invalidateOnRefresh: true,
              },
            },
          );
        });

        return () => {
          gsap.set(photos, { clearProps: "transform" });
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // A gold "Read" badge trails the cursor over the cards on fine pointers.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const badge = root.querySelector<HTMLElement>("[data-journal-read]");
      const grid = root.querySelector<HTMLElement>("[data-journal-grid]");
      const cards = gsap.utils.toArray<HTMLElement>("[data-journal-card]", root);
      if (!badge || !grid || cards.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const xTo = gsap.quickTo(badge, "x", { duration: 0.35, ease: "power3" });
          const yTo = gsap.quickTo(badge, "y", { duration: 0.35, ease: "power3" });

          const onMove = (event: PointerEvent) => {
            xTo(event.clientX - 44);
            yTo(event.clientY - 44);
          };
          const show = () => {
            gsap.to(badge, { autoAlpha: 1, duration: 0.3, ease: "power2.out" });
          };
          const hide = () => {
            gsap.to(badge, { autoAlpha: 0, duration: 0.25, ease: "power2.out" });
          };

          grid.addEventListener("pointermove", onMove);
          grid.addEventListener("pointerleave", hide);
          const enters = cards.map((card) => {
            const onEnter = () => show();
            card.addEventListener("pointerenter", onEnter);
            return () => card.removeEventListener("pointerenter", onEnter);
          });

          return () => {
            grid.removeEventListener("pointermove", onMove);
            grid.removeEventListener("pointerleave", hide);
            enters.forEach((cleanup) => cleanup());
            gsap.set(badge, { clearProps: "transform,opacity,visibility" });
          };
        },
      );

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  const [lead, ...rows] = journalPosts;

  return (
    <section ref={rootRef} className="home-journal section" data-home-journal>
      <div className="shell">
        <header className="home-journal__head">
          <div>
            <h2 id="home-journal-heading" className="home-journal__title">
              From the journal
            </h2>
            <p className="home-journal__sub">Ideas, trends and behind-the-scenes insight.</p>
          </div>
          <ButtonLink href={ALL_POSTS_HREF} className="home-journal__cta">
            Read the Journal
          </ButtonLink>
        </header>

        <div className="journal-grid" data-journal-grid>
          <article className="journal-card journal-card--lead" data-journal-card>
            <figure className="journal-card__media" data-journal-media>
              <span className="journal-card__zoom" data-journal-zoom>
                <Image
                  src={lead.image.src}
                  alt={lead.image.alt}
                  width={lead.image.width}
                  height={lead.image.height}
                  sizes="(max-width: 767px) 100vw, 50vw"
                  data-journal-img
                />
              </span>
            </figure>
            <div className="journal-card__body">
              <p className="journal-chip">{lead.category}</p>
              <h3 className="journal-card__title">
                <Link href={ALL_POSTS_HREF} className="journal-card__link">
                  <span className="journal-card__name">{lead.title}</span>
                </Link>
              </h3>
              <div className="journal-card__foot">
                <span className="journal-card__author">
                  <span className="journal-card__avatar">
                    <Image
                      src={images.studioAvatar.src}
                      alt={images.studioAvatar.alt}
                      width={32}
                      height={32}
                      sizes="32px"
                    />
                  </span>
                  <span className="journal-card__by">{site.name}</span>
                </span>
                <Link
                  href={ALL_POSTS_HREF}
                  className="journal-card__arrow"
                  aria-label={`Read ${lead.title}`}
                >
                  <ArrowIcon />
                </Link>
              </div>
            </div>
          </article>

          <div className="journal-stack">
            {rows.map((post) => (
              <article
                key={post.title}
                className="journal-card journal-card--row"
                data-journal-card
              >
                <figure className="journal-card__media" data-journal-media>
                  <span className="journal-card__zoom" data-journal-zoom>
                    <Image
                      src={post.image.src}
                      alt={post.image.alt}
                      width={post.image.width}
                      height={post.image.height}
                      sizes="(max-width: 767px) 100vw, 20vw"
                      data-journal-img
                    />
                  </span>
                </figure>
                <div className="journal-card__body">
                  <p className="journal-chip">{post.category}</p>
                  <h3 className="journal-card__title">
                    <Link href={ALL_POSTS_HREF} className="journal-card__link">
                      <span className="journal-card__name">{post.title}</span>
                    </Link>
                  </h3>
                  <div className="journal-card__foot">
                    <span className="journal-card__author">
                      <span className="journal-card__avatar">
                        <Image
                          src={images.studioAvatar.src}
                          alt={images.studioAvatar.alt}
                          width={32}
                          height={32}
                          sizes="32px"
                        />
                      </span>
                      <span className="journal-card__by">{site.name}</span>
                    </span>
                    <Link
                      href={ALL_POSTS_HREF}
                      className="journal-card__arrow"
                      aria-label={`Read ${post.title}`}
                    >
                      <ArrowIcon />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <div className="prj-view-cursor journal-read-cursor" data-journal-read aria-hidden="true">
        Read
      </div>
    </section>
  );
}

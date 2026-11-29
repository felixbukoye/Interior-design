"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { projects } from "@/data/projects";
import { gsap, useGSAP } from "@/lib/gsap";
import { Draggable, Flip } from "@/lib/gsap-advanced";
import { ArrowIcon } from "@/components/ui/ArrowIcon";
import { ButtonLink } from "@/components/ui/ButtonLink";

const ALL_PROJECTS_HREF = "/projects";

/**
 * The featured cards: one warm home, one café and one workspace, each named
 * after its entry in the project library. The category labels and card copy
 * come from the section spec; the city is read from each project's location.
 */
const featuredStories = [
  {
    slug: "ikoyi-courtyard-house",
    category: "Residential",
    description: "A warm, minimal family home built around natural light and texture.",
  },
  {
    slug: "olosa-street-kitchen",
    category: "Hospitality",
    description: "A contemporary café where stone, timber and soft lighting set the mood.",
  },
  {
    slug: "adeola-odeku-studio",
    category: "Commercial",
    description: "A workspace designed for focus, collaboration and brand presence.",
  },
];

const featuredCards = featuredStories.map((story) => {
  const project = projects.find((entry) => entry.slug === story.slug);
  if (!project) throw new Error(`Unknown featured project: ${story.slug}`);
  return {
    project,
    category: story.category,
    description: story.description,
    city: project.location.split(",").pop()?.trim() ?? project.location,
  };
});

/**
 * FLIP the card's photograph to a full-screen overlay over 0.6s, then hand
 * over to the router. Used on fine-pointer devices only; everyone else gets
 * the plain link navigation.
 */
function flipToFullscreen(source: HTMLImageElement, done: () => void) {
  const rect = source.getBoundingClientRect();
  const overlay = document.createElement("div");
  overlay.className = "prj-flip";
  overlay.setAttribute("aria-hidden", "true");
  const clone = document.createElement("img");
  clone.className = "prj-flip__img";
  clone.src = source.currentSrc || source.src;
  clone.alt = "";
  clone.style.left = `${rect.left}px`;
  clone.style.top = `${rect.top}px`;
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;
  overlay.appendChild(clone);
  document.body.appendChild(overlay);

  const state = Flip.getState(clone);
  clone.style.left = "0px";
  clone.style.top = "0px";
  clone.style.width = "100vw";
  clone.style.height = "100vh";
  clone.style.borderRadius = "0px";
  Flip.from(state, {
    duration: 0.6,
    ease: "luxe",
    absolute: false,
    onComplete: () => {
      overlay.remove();
      done();
    },
  });
}

/**
 * The home featured projects showcase: a cream header row with the "View All
 * Projects" call to action, three tall portrait cards with gold caption
 * lines, and prev/next controls that drive the draggable slider below
 * 1024px. Motion is transform-, opacity- and clip-only; reduced-motion users
 * get plain fades and native horizontal scrolling.
 */
export function HomeProjects() {
  const rootRef = useRef<HTMLElement>(null);
  const didDragRef = useRef(false);
  const router = useRouter();

  // Cards rise into place while their photographs clip open, staggered
  // 0.12s apart.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-project-card]", root);
      const medias = gsap.utils.toArray<HTMLElement>("[data-project-media]", root);
      const track = root.querySelector<HTMLElement>("[data-projects-track]");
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
        gsap.set(cards, { y: 56, autoAlpha: 0 });
        gsap.set(medias, { clipPath: "inset(100% 0 0 0 round 6px)" });
        gsap
          .timeline({
            scrollTrigger: { trigger: track, start: "top 85%", once: true },
            onComplete: () => {
              gsap.set(cards, { clearProps: "transform,opacity,visibility" });
              gsap.set(medias, { clearProps: "clipPath" });
            },
          })
          .to(cards, { y: 0, autoAlpha: 1, duration: 1, ease: "soft", stagger: 0.12 }, 0)
          .to(medias, { clipPath: "inset(0% 0 0 0 round 6px)", duration: 1.15, ease: "soft", stagger: 0.12 }, 0);
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // Each photograph parallaxes inside its mask from yPercent -8 to 8 on
  // scroll; the three columns catch up at different speeds.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const photos = gsap.utils.toArray<HTMLElement>("[data-project-zoom] img", root);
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
                trigger: photo.closest("[data-project-card]"),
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

  // A gold "View" badge trails the cursor over the cards on fine pointers.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const badge = root.querySelector<HTMLElement>("[data-projects-view]");
      const track = root.querySelector<HTMLElement>("[data-projects-track]");
      const cards = gsap.utils.toArray<HTMLElement>("[data-project-card]", root);
      if (!badge || !track || cards.length === 0) return;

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

          track.addEventListener("pointermove", onMove);
          track.addEventListener("pointerleave", hide);
          const enters = cards.map((card) => {
            const onEnter = () => show();
            card.addEventListener("pointerenter", onEnter);
            return () => card.removeEventListener("pointerenter", onEnter);
          });

          return () => {
            track.removeEventListener("pointermove", onMove);
            track.removeEventListener("pointerleave", hide);
            enters.forEach((cleanup) => cleanup());
            gsap.set(badge, { clearProps: "transform,opacity,visibility" });
          };
        },
      );

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // Below 1024px the row becomes a draggable slider with inertia and
  // snapping; the arrows and the 1/3 counter move it one card at a time.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const track = root.querySelector<HTMLElement>("[data-projects-track]");
      const cards = gsap.utils.toArray<HTMLElement>("[data-project-card]", root);
      const prev = root.querySelector<HTMLButtonElement>("[data-projects-prev]");
      const next = root.querySelector<HTMLButtonElement>("[data-projects-next]");
      const counter = root.querySelector<HTMLElement>("[data-projects-counter]");
      if (!track || cards.length === 0 || !prev || !next || !counter) return;

      const minXFor = () => Math.min(0, track.clientWidth - track.scrollWidth);
      const snapsFor = () => cards.map((card) => Math.max(minXFor(), -card.offsetLeft));
      const nearestIndex = (values: number[], value: number) => {
        let best = 0;
        for (let i = 1; i < values.length; i += 1) {
          if (Math.abs(values[i] - value) < Math.abs(values[best] - value)) best = i;
        }
        return best;
      };

      const mm = gsap.matchMedia();
      let draggable: Draggable | null = null;
      let dragResetTimer: ReturnType<typeof setTimeout> | undefined;

      const getPos = () => (draggable ? draggable.x : -track.scrollLeft);
      const renderCounter = () => {
        const index = nearestIndex(snapsFor(), getPos());
        counter.textContent = `${index + 1}/${cards.length}`;
        return index;
      };

      const goTo = (x: number) => {
        if (draggable) {
          gsap.to(track, {
            x,
            duration: 0.65,
            ease: "luxe",
            onUpdate: () => draggable?.update(),
            onComplete: renderCounter,
          });
        } else {
          track.scrollTo({ left: -x, behavior: "smooth" });
        }
      };

      const step = (delta: number) => {
        const snaps = snapsFor();
        const index = nearestIndex(snaps, getPos());
        const target = Math.min(Math.max(index + delta, 0), snaps.length - 1);
        goTo(snaps[target]);
      };

      const onPrev = () => step(-1);
      const onNext = () => step(1);
      const onScroll = () => renderCounter();
      prev.addEventListener("click", onPrev);
      next.addEventListener("click", onNext);
      track.addEventListener("scroll", onScroll, { passive: true });

      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        const [instance] = Draggable.create(track, {
          type: "x",
          inertia: true,
          edgeResistance: 0.85,
          dragResistance: 0.1,
          bounds: { minX: minXFor(), maxX: 0 },
          cursor: "grab",
          activeCursor: "grabbing",
          snap: {
            x: (value: number) => {
              const snaps = snapsFor();
              return snaps[nearestIndex(snaps, value)];
            },
          },
          onDragStart(this: Draggable) {
            didDragRef.current = true;
            const active = cards[nearestIndex(snapsFor(), this.x)];
            gsap.to(active, { scale: 0.97, duration: 0.3, ease: "power2.out" });
          },
          onDragEnd(this: Draggable) {
            const active = cards[nearestIndex(snapsFor(), this.x)];
            gsap.to(active, { scale: 1, duration: 0.45, ease: "power2.out" });
            renderCounter();
            dragResetTimer = setTimeout(() => {
              didDragRef.current = false;
            }, 350);
          },
          onThrowComplete() {
            gsap.to(cards, { scale: 1, duration: 0.45, ease: "power2.out" });
            renderCounter();
          },
        });
        draggable = instance ?? null;

        return () => {
          clearTimeout(dragResetTimer);
          draggable?.kill();
          draggable = null;
          gsap.set(track, { clearProps: "transform" });
          gsap.set(cards, { clearProps: "transform" });
        };
      });

      const onResize = () => {
        draggable?.applyBounds({ minX: minXFor(), maxX: 0 });
        renderCounter();
      };
      window.addEventListener("resize", onResize);

      return () => {
        prev.removeEventListener("click", onPrev);
        next.removeEventListener("click", onNext);
        track.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        mm.revert();
      };
    },
    { scope: rootRef },
  );

  // Clicking a card flips its photograph to full screen before routing to
  // the projects archive. Reduced-motion and touch users navigate directly.
  const handleCardClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (didDragRef.current) {
      event.preventDefault();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;

    event.preventDefault();
    const img = event.currentTarget.closest("[data-project-card]")?.querySelector("img");
    if (!img) {
      router.push(ALL_PROJECTS_HREF);
      return;
    }
    flipToFullscreen(img, () => router.push(ALL_PROJECTS_HREF));
  };

  return (
    <section
      ref={rootRef}
      className="home-projects tone-cream section"
      aria-labelledby="home-projects-heading"
      data-home-projects
    >
      <div className="shell">
        {/* Header row: title and subheadline left, gold button right. */}
        <div className="home-projects__head">
          <div>
            <h2 id="home-projects-heading" className="home-projects__title" data-projects-title>
              Selected work
            </h2>
            <p className="home-projects__sub" data-projects-sub>
              Spaces we are proud to have shaped.
            </p>
          </div>
          <ButtonLink href={ALL_PROJECTS_HREF} className="home-projects__all">
            View All Projects
          </ButtonLink>
        </div>

        {/* Three portrait cards; below 1024px this row is the drag track. */}
        <div className="home-projects__track" data-projects-track>
          {featuredCards.map(({ project, category, description, city }) => (
            <article className="prj-card" data-project-card key={project.slug}>
              <div className="prj-card__media" data-project-media>
                <div className="prj-card__zoom" data-project-zoom>
                  <Image
                    src={project.image.src}
                    alt={project.image.alt}
                    fill
                    sizes="(min-width: 1024px) 28vw, 78vw"
                    loading="eager"
                    style={{ objectFit: "cover" }}
                  />
                </div>
              </div>
              <div className="prj-card__caption">
                <Link
                  href={ALL_PROJECTS_HREF}
                  className="prj-card__link"
                  data-project-name
                  onClick={handleCardClick}
                >
                  <span className="prj-card__name">{project.name}</span>
                </Link>
                <p className="prj-card__meta" data-project-meta>{`${category}, ${city}`}</p>
                <p className="prj-card__desc" data-project-desc>
                  {description}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* Slider controls: shown where the row becomes draggable. */}
        <div className="home-projects__controls" data-projects-controls>
          <button
            type="button"
            className="circle-arrow prj-nav prj-nav--prev"
            data-projects-prev
            aria-label="Previous project"
          >
            <ArrowIcon />
          </button>
          <button
            type="button"
            className="circle-arrow prj-nav"
            data-projects-next
            aria-label="Next project"
          >
            <ArrowIcon />
          </button>
          <p className="home-projects__counter" data-projects-counter aria-live="polite">
            1/3
          </p>
        </div>
      </div>

      {/* "View" cursor badge for the cards (fine pointers only). */}
      <div className="prj-view-cursor" data-projects-view aria-hidden="true">
        View
      </div>
    </section>
  );
}

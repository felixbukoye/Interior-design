"use client";

import { useRef } from "react";
import Image from "next/image";
import { testimonials } from "@/data/testimonials";
import { gsap, useGSAP, SplitText } from "@/lib/gsap";
import { Draggable } from "@/lib/gsap-advanced";
import { ArrowIcon } from "@/components/ui/ArrowIcon";

const AUTOPLAY_SECONDS = 7;
const SWIPE_THRESHOLD = 60;

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * The client testimonials: a portrait photograph wipes between slides while
 * the quote's masked lines slide up and out and the next lines slide in, the
 * attribution cross-fades, the counter rolls and the gold quotation mark
 * pops in with an elastic ease. Slides advance on the circle arrows, the
 * keyboard, a swipe or the 7s autoplay (paused while the section is hovered
 * or focused, with a gold progress line ticking across). The gold arc turns
 * slowly and counter-rotates on scroll while the photograph parallaxes
 * inside its frame. Reduced motion gets instant swaps and no autoplay.
 */
export function HomeTestimonials() {
  const rootRef = useRef<HTMLElement>(null);
  const indexRef = useRef(0);
  const busyRef = useRef(false);
  const autoplayRef = useRef<gsap.core.Timeline | null>(null);

  function startAutoplay() {
    const root = rootRef.current;
    const bar = root?.querySelector<HTMLElement>("[data-testimonials-progress]");
    if (!root || !bar) return;
    autoplayRef.current?.kill();
    autoplayRef.current = null;
    // Reduced motion keeps the slider manual: no ticking progress line.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(bar, { scaleX: 0 });
      return;
    }
    gsap.set(bar, { scaleX: 0, transformOrigin: "left center" });
    autoplayRef.current = gsap
      .timeline({ onComplete: () => goTo(indexRef.current + 1) })
      .to(bar, { scaleX: 1, duration: AUTOPLAY_SECONDS, ease: "none" });
  }

  function goTo(next: number) {
    const root = rootRef.current;
    if (!root || busyRef.current) return;

    const total = testimonials.length;
    const target = ((next % total) + total) % total;
    const from = indexRef.current;
    if (target === from) return;

    indexRef.current = target;
    startAutoplay();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const quoteEl = root.querySelector<HTMLElement>("[data-testimonials-quote]");
    const mark = root.querySelector<HTMLElement>("[data-testimonials-mark]");
    const photoSlides = gsap.utils.toArray<HTMLElement>("[data-photo-slide]", root);
    const attribSlides = gsap.utils.toArray<HTMLElement>("[data-attrib-slide]", root);
    const rollTrack = root.querySelector<HTMLElement>("[data-counter-roll]");

    const swapStatic = () => {
      photoSlides.forEach((slide, i) => {
        slide.style.clipPath =
          i === target ? "inset(0% 0% 0% 0% round 6px)" : "inset(0% 0% 0% 100% round 6px)";
        slide.style.zIndex = i === target ? "2" : "1";
      });
      attribSlides.forEach((slide, i) => {
        gsap.set(slide, { autoAlpha: i === target ? 1 : 0 });
      });
      if (quoteEl) quoteEl.textContent = testimonials[target].quote;
      if (rollTrack) rollTrack.style.transform = `translateY(${-50 * target}%)`;
    };

    if (reduce) {
      swapStatic();
      return;
    }

    busyRef.current = true;

    // The photograph wipes between slides; the outgoing slide sits under the
    // incoming one when moving forward and wipes away when moving back.
    const outgoingPhoto = photoSlides[from];
    const incomingPhoto = photoSlides[target];
    if (incomingPhoto && outgoingPhoto) {
      gsap.killTweensOf([incomingPhoto, outgoingPhoto]);
      if (target > from) {
        incomingPhoto.style.zIndex = "2";
        outgoingPhoto.style.zIndex = "1";
        gsap.fromTo(
          incomingPhoto,
          { clipPath: "inset(0% 0% 0% 100% round 6px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 6px)",
            duration: 0.75,
            ease: "luxe",
          },
        );
      } else {
        incomingPhoto.style.zIndex = "1";
        outgoingPhoto.style.zIndex = "2";
        gsap.set(incomingPhoto, { clipPath: "inset(0% 0% 0% 0% round 6px)" });
        gsap.to(outgoingPhoto, {
          clipPath: "inset(0% 0% 0% 100% round 6px)",
          duration: 0.75,
          ease: "luxe",
        });
      }
    }

    // The attribution cross-fades.
    if (attribSlides[from]) {
      gsap.to(attribSlides[from], { autoAlpha: 0, duration: 0.4, ease: "power1.out" });
    }
    if (attribSlides[target]) {
      gsap.fromTo(
        attribSlides[target],
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.55, ease: "power1.out" },
      );
    }

    // The counter rolls to the next number.
    if (rollTrack) {
      gsap.to(rollTrack, {
        yPercent: -50 * target,
        duration: 0.55,
        ease: "power2.inOut",
      });
    }

    // The quotation mark scales in with an elastic ease on every slide.
    if (mark) {
      gsap.fromTo(
        mark,
        { scale: 0.55, autoAlpha: 0.35 },
        { scale: 1, autoAlpha: 1, duration: 0.95, ease: "elastic.out(1, 0.55)" },
      );
    }

    // The current quote lines slide up and out, then the next lines slide in.
    const runQuote = async () => {
      if (!quoteEl) return;
      const outgoing = SplitText.create(quoteEl, { type: "lines", mask: "lines" });
      await gsap.to(outgoing.lines, {
        yPercent: -110,
        autoAlpha: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: "power2.in",
      });
      // Revert before swapping the text: revert restores the original HTML.
      outgoing.revert();
      quoteEl.textContent = testimonials[target].quote;
      const incoming = SplitText.create(quoteEl, { type: "lines", mask: "lines" });
      await gsap.fromTo(
        incoming.lines,
        { yPercent: 110, autoAlpha: 0 },
        {
          yPercent: 0,
          autoAlpha: 1,
          duration: 0.55,
          stagger: 0.06,
          ease: "power3.out",
        },
      );
      incoming.revert();
      busyRef.current = false;
    };
    void runQuote();
  }

  // Keyboard arrows step through the slides when focus is within the slider.
  function handleKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(indexRef.current + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(indexRef.current - 1);
    }
  }

  // The entrance: the photograph clips open, the copy rises and the gold
  // quotation mark pops in. Autoplay begins once the section is on screen.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const photo = root.querySelector<HTMLElement>("[data-testimonials-photo]");
      const mark = root.querySelector<HTMLElement>("[data-testimonials-mark]");
      const copy = gsap.utils.toArray<HTMLElement>(
        "[data-testimonials-quote], [data-testimonials-attrib], [data-testimonials-controls]",
        root,
      );
      if (!photo || !mark || copy.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(photo, { clipPath: "inset(100% 0% 0% 0% round 6px)" });
        gsap.set(copy, { y: 32, autoAlpha: 0 });
        gsap.set(mark, { scale: 0.5, autoAlpha: 0 });
        gsap
          .timeline({
            scrollTrigger: { trigger: root, start: "top 85%", once: true },
            onComplete: () => {
              gsap.set(photo, { clearProps: "clipPath" });
              gsap.set(copy, { clearProps: "transform,opacity,visibility" });
              gsap.set(mark, { clearProps: "transform,opacity,visibility" });
              startAutoplay();
            },
          })
          .to(photo, { clipPath: "inset(0% 0% 0% 0% round 6px)", duration: 1.1, ease: "soft" }, 0)
          .to(copy, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.1 }, 0.15)
          .to(
            mark,
            { scale: 1, autoAlpha: 1, duration: 0.95, ease: "elastic.out(1, 0.55)" },
            0.3,
          );
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // The gold arc turns slowly on its own and counter-rotates with the scroll;
  // the photographs parallax inside their frames.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const arc = root.querySelector<HTMLElement>("[data-testimonials-arc]");
      const arcSvg = root.querySelector<SVGElement>("[data-testimonials-arc-svg]");
      const photos = gsap.utils.toArray<HTMLImageElement>("[data-photo-img]", root);
      if (!arc || !arcSvg) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const spin = gsap.to(arcSvg, {
          rotation: 360,
          duration: 120,
          ease: "none",
          repeat: -1,
          transformOrigin: "50% 50%",
        });
        const counter = gsap.to(arc, {
          rotation: -140,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        });
        const parallaxes = photos.map((photo) =>
          gsap.fromTo(
            photo,
            { yPercent: -8 },
            {
              yPercent: 8,
              ease: "none",
              scrollTrigger: {
                trigger: root,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6,
                invalidateOnRefresh: true,
              },
            },
          ),
        );

        return () => {
          spin.kill();
          counter.kill();
          parallaxes.forEach((tween) => tween.kill());
          gsap.set([arc, arcSvg, ...photos], { clearProps: "transform" });
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // A swipe (Draggable) steps through the slides with a rubber-band pull.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const row = root.querySelector<HTMLElement>("[data-testimonials-row]");
      if (!row) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const draggable = Draggable.create(row, {
          type: "x",
          bounds: { minX: -140, maxX: 140 },
          edgeResistance: 0.85,
          onDragEnd(this: Draggable) {
            const dx = this.x;
            gsap.to(row, { x: 0, duration: 0.5, ease: "soft" });
            if (dx <= -SWIPE_THRESHOLD) goTo(indexRef.current + 1);
            else if (dx >= SWIPE_THRESHOLD) goTo(indexRef.current - 1);
          },
        })[0];

        return () => {
          draggable.kill();
          gsap.set(row, { clearProps: "transform" });
        };
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      className="home-testimonials tone-espresso section"
      data-home-testimonials
      onKeyDown={handleKeyDown}
      onPointerEnter={() => autoplayRef.current?.pause()}
      onPointerLeave={() => autoplayRef.current?.play()}
      onFocus={() => autoplayRef.current?.pause()}
      onBlur={() => autoplayRef.current?.play()}
    >
      <div className="testimonials-arc" data-testimonials-arc aria-hidden="true">
        <svg
          className="testimonials-arc__svg"
          data-testimonials-arc-svg
          viewBox="0 0 360 360"
          fill="none"
        >
          <circle
            cx="180"
            cy="180"
            r="179"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="760 368"
          />
        </svg>
      </div>

      <div className="shell">
        <header className="home-testimonials__head">
          <p className="eyebrow">Testimonials</p>
          <h2 id="home-testimonials-heading" className="home-testimonials__title">
            In our clients&apos; words
          </h2>
        </header>

        <div className="testimonials-row" data-testimonials-row>
          <div className="testimonials-photo" data-testimonials-photo>
            {testimonials.map((testimonial, index) => (
              <figure
                key={testimonial.name}
                className="testimonials-photo__slide"
                data-photo-slide
                style={{
                  clipPath:
                    index === 0
                      ? "inset(0% 0% 0% 0% round 6px)"
                      : "inset(0% 0% 0% 100% round 6px)",
                  zIndex: index === 0 ? 2 : 1,
                }}
              >
                <Image
                  src={testimonial.photo.src}
                  alt={testimonial.photo.alt}
                  width={testimonial.photo.width}
                  height={testimonial.photo.height}
                  sizes="(max-width: 767px) 100vw, 40vw"
                  data-photo-img
                />
              </figure>
            ))}
          </div>

          <div className="testimonials-quote">
            <span className="testimonials-mark" data-testimonials-mark aria-hidden="true">
              {"\u201C"}
            </span>
            <blockquote className="testimonials-text" data-testimonials-quote aria-live="polite">
              {testimonials[0].quote}
            </blockquote>

            <div className="testimonials-attrib" data-testimonials-attrib>
              {testimonials.map((testimonial, index) => (
                <div
                  key={testimonial.name}
                  className="testimonials-attrib__slide"
                  data-attrib-slide
                  style={index === 0 ? undefined : { opacity: 0, visibility: "hidden" }}
                >
                  <span className="testimonials-avatar">
                    <Image
                      src={testimonial.avatar.src}
                      alt={testimonial.avatar.alt}
                      width={48}
                      height={48}
                      sizes="48px"
                    />
                  </span>
                  <span className="testimonials-person">
                    <span className="testimonials-name">{testimonial.name}</span>
                    <span className="testimonials-role">{testimonial.role}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="testimonials-controls" data-testimonials-controls>
              <div className="testimonials-arrows">
                <button
                  type="button"
                  className="testimonials-arrow testimonials-arrow--prev"
                  data-testimonials-prev
                  aria-label="Previous testimonial"
                  onClick={() => goTo(indexRef.current - 1)}
                >
                  <ArrowIcon />
                </button>
                <button
                  type="button"
                  className="testimonials-arrow testimonials-arrow--next"
                  data-testimonials-next
                  aria-label="Next testimonial"
                  onClick={() => goTo(indexRef.current + 1)}
                >
                  <ArrowIcon />
                </button>
              </div>

              <p className="testimonials-counter" data-testimonials-counter>
                <span className="testimonials-counter__roll" aria-hidden="true">
                  <span className="testimonials-counter__track" data-counter-roll>
                    {testimonials.map((testimonial, index) => (
                      <span key={testimonial.name}>{pad(index + 1)}</span>
                    ))}
                  </span>
                </span>
                <span>{` / ${pad(testimonials.length)}`}</span>
              </p>
            </div>

            <div className="testimonials-progress" aria-hidden="true">
              <span className="testimonials-progress__bar" data-testimonials-progress />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

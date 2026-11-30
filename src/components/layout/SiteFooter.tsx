"use client";

import { useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { footerServices, projectTypes, studioNav } from "@/data/navigation";
import { footer as content, site, studioName } from "@/data/site";
import { gsap, SplitText, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useMotion } from "@/components/motion/MotionProvider";
import { Magnetic } from "@/components/motion/Magnetic";
import { NewsletterForm } from "@/components/newsletter/NewsletterForm";
import { InstagramIcon } from "@/components/ui/InstagramIcon";
import { PinterestIcon } from "@/components/ui/PinterestIcon";
import { LinkedInIcon } from "@/components/ui/LinkedInIcon";
import { ArrowIcon } from "@/components/ui/ArrowIcon";

// Hydrate with the server snapshot, then use the current UTC year on the
// client. A page built before New Year can never hydrate with a different date.
const subscribeToYear = () => () => {};
const getCurrentYear = () => new Date().getUTCFullYear();

const projectLinks = projectTypes;
const studioLinks = studioNav.map(({ label, href }) => ({ label, href }));

/**
 * The footer. In flow by default — always fully visible, never clipped.
 * On large screens where the whole footer fits the viewport, the JS adds
 * .site-footer--curtain and a spacer reserves its height, so the main
 * column lifts away to reveal it pinned to the viewport bottom ("curtain
 * reveal"). Contains the large tagline, the newsletter card, four link
 * columns (accordions on mobile), a giant JS-fitted, interactive
 * "EDEN INTERIORS" wordmark and the legal row.
 *
 * Scroll-driven pieces re-measure the footer at runtime and refresh
 * ScrollTrigger on resize and once fonts settle.
 */
export function SiteFooter({ initialYear }: { initialYear: number }) {
  const year = useSyncExternalStore(subscribeToYear, getCurrentYear, () => initialYear);
  const { scrollTo } = useMotion();

  const footerRef = useRef<HTMLElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLHeadingElement>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement>(null);
  const wordmarkFitRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const footer = footerRef.current;
      const spacer = spacerRef.current;
      const tagline = taglineRef.current;
      const wrap = wordmarkWrapRef.current;
      const fit = wordmarkFitRef.current;
      if (!footer || !spacer) return;

      // ---- Curtain vs static mode ------------------------------------------
      // The curtain reveal only works when the whole footer fits the
      // viewport. Otherwise the footer renders in the normal flow so its
      // top never clips. Re-evaluated on resize and once fonts settle.
      const lgMql = window.matchMedia("(min-width: 1024px)");
      const reducedMql = window.matchMedia("(prefers-reduced-motion: reduce)");
      let uncoverAnim: gsap.core.Tween | null = null;
      let uncoverST: ScrollTrigger | null = null;

      const applyMode = () => {
        const wantCurtain =
          lgMql.matches && !reducedMql.matches && footer.offsetHeight <= window.innerHeight;
        footer.classList.toggle("site-footer--curtain", wantCurtain);
        // The spacer stays in flow in both modes as the scroll-trigger
        // anchor; it reserves height only in curtain mode.
        spacer.style.height = wantCurtain ? `${footer.offsetHeight}px` : "0px";

        uncoverST?.kill();
        uncoverAnim?.kill();
        uncoverST = null;
        uncoverAnim = null;
        gsap.set(footer, { clearProps: "transform" });

        if (wantCurtain) {
          uncoverAnim = gsap.fromTo(
            footer,
            { yPercent: -30 },
            { yPercent: 0, ease: "none", paused: true },
          );
          uncoverST = ScrollTrigger.create({
            trigger: spacer,
            start: "top bottom",
            end: "bottom bottom",
            scrub: true,
            animation: uncoverAnim,
          });
        }
        ScrollTrigger.refresh();
      };

      // ---- Wordmark: fit one line to the container width ------------------
      const fitWordmark = () => {
        if (!wrap || !fit) return;
        fit.style.fontSize = "100px";
        const base = fit.offsetWidth;
        if (base > 0 && wrap.clientWidth > 0) {
          const fs = (wrap.clientWidth / base) * 100;
          fit.style.fontSize = `${fs}px`;
          // Line box is 0.85em; caps end ~0.675em down. A 0.62em wrap
          // crops the cap bottoms by roughly 8%.
          wrap.style.height = `${Math.round(fs * 0.62)}px`;
        }
      };
      fitWordmark();

      // Rebuilt whenever the layout re-measures (resize / fonts).
      let hoverRebuild: (() => void) | null = null;
      const refreshLayout = () => {
        fitWordmark();
        applyMode();
        hoverRebuild?.();
      };
      window.addEventListener("resize", refreshLayout);
      let fontsCancelled = false;
      document.fonts?.ready.then(() => {
        if (!fontsCancelled) refreshLayout();
      });

      const mm = gsap.matchMedia();
      applyMode();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(footer, { clearProps: "transform" });
        if (!fit) return;
        const split = SplitText.create(fit, {
          type: "chars",
          mask: "chars",
          charsClass: "wm-char",
        });
        split.chars.forEach((char) => char.setAttribute("aria-hidden", "true"));
        gsap.set(split.chars, { backgroundPosition: "0% 0%" });
        wrap?.classList.add("footer-wordmark--filled");
        return () => split.revert();
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // ---- Tagline: masked word rise as the footer enters ---------------
        let taglineSplit: SplitText | null = null;
        if (tagline) {
          taglineSplit = SplitText.create(tagline, {
            type: "words",
            mask: "words",
            wordsClass: "split-word",
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.words, {
                yPercent: 115,
                duration: 1.05,
                ease: "soft",
                stagger: 0.07,
                scrollTrigger: { trigger: spacer, start: "top 55%", once: true },
              });
            },
          });
        }

        // ---- Wordmark: masked char rise ------------------------------------
        let wordmarkSplit: SplitText | null = null;
        if (fit) {
          wordmarkSplit = SplitText.create(fit, {
            type: "chars",
            mask: "chars",
            charsClass: "wm-char",
          });
          wordmarkSplit.chars.forEach((char) => char.setAttribute("aria-hidden", "true"));
          gsap.set(wordmarkSplit.chars, {
            yPercent: 110,
            rotation: 6,
          });
          gsap.to(wordmarkSplit.chars, {
            yPercent: 0,
            rotation: 0,
            duration: 1.4,
            ease: "soft",
            stagger: 0.045,
            scrollTrigger: { trigger: spacer, start: "top 45%", once: true },
          });
        }

        // ---- Wordmark scroll fill, left to right, scrubbed ----------------
        gsap.to(gsap.utils.toArray<HTMLElement>(".wm-char", fit), {
          backgroundPosition: "0% 0%",
          ease: "none",
          stagger: 0.05,
          scrollTrigger: { trigger: spacer, start: "top 90%", end: "top 20%", scrub: 1 },
        });

        // ---- Idle wave (half intensity where there is no hover) -----------
        const touch = window.matchMedia("(hover: none)").matches;
        gsap.to(gsap.utils.toArray<HTMLElement>(".wm-char-mask", fit), {
          y: touch ? -2 : -4,
          duration: 3,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          stagger: { each: 0.1 },
        });

        // ---- Hover wave (fine pointers only) --------------------------------
        const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        let hoverCleanup: (() => void) | undefined;
        if (finePointer && fit) {
          const buildQuickTos = () =>
            gsap.utils.toArray<HTMLElement>(".wm-char", fit).map((char) => ({
              char,
              yTo: gsap.quickTo(char, "y", { duration: 0.55, ease: "power3.out" }),
              center: char.offsetLeft + char.offsetWidth / 2,
            }));

          const killQuickTos = () => {
            for (const { yTo } of channels) {
              (yTo as unknown as { tween?: { kill: () => void } }).tween?.kill();
            }
          };

          let channels = buildQuickTos();
          const text = fit;

          hoverRebuild = () => {
            killQuickTos();
            channels = buildQuickTos();
          };

          const onMove = (event: PointerEvent) => {
            const rect = text.getBoundingClientRect();
            const x = event.clientX - rect.left;
            for (const { char, yTo, center } of channels) {
              const distance = Math.abs(x - center);
              const influence = Math.max(0, 1 - distance / 180);
              const eased = influence * influence * (3 - 2 * influence);
              yTo(-24 * eased);
              char.style.setProperty("--wght", String(Math.round(300 + 400 * eased)));
              char.classList.toggle("is-hot", distance < 180);
            }
          };

          const onLeave = () => {
            const chars = channels.map(({ char }) => char);
            gsap.to(chars, {
              y: 0,
              duration: 1.3,
              ease: "elastic.out(1, 0.35)",
              overwrite: "auto",
              onComplete: () => {
                channels = buildQuickTos();
              },
            });
            for (const { char } of channels) {
              char.style.setProperty("--wght", "300");
              char.classList.remove("is-hot");
            }
          };

          text.addEventListener("pointermove", onMove);
          text.addEventListener("pointerleave", onLeave);

          hoverCleanup = () => {
            text.removeEventListener("pointermove", onMove);
            text.removeEventListener("pointerleave", onLeave);
            hoverRebuild = null;
            killQuickTos();
            gsap.set(gsap.utils.toArray<HTMLElement>(".wm-char", fit), { clearProps: "transform" });
          };
        }

        return () => {
          taglineSplit?.revert();
          wordmarkSplit?.revert();
          hoverCleanup?.();
        };
      });

      return () => {
        fontsCancelled = true;
        window.removeEventListener("resize", refreshLayout);
        uncoverST?.kill();
        uncoverAnim?.kill();
        gsap.set(footer, { clearProps: "transform" });
        mm.revert();
      };
    },
    { scope: footerRef },
  );

  const scrollTop = () => scrollTo(document.body);

  return (
    <>
      {/* Sits before the footer as the scroll-trigger anchor: its top is the
          footer's top in both curtain and static mode. */}
      <div ref={spacerRef} className="footer-spacer" aria-hidden="true" />

      <footer ref={footerRef} className="site-footer" data-tone="ink">
        <div className="shell">
          {/* ---- Top row: tagline + subscribe card ---- */}
          <div className="footer-top">
            <h2 ref={taglineRef} className="footer-tagline">
              <span className="footer-tagline__line">{content.taglineLine1}</span>{" "}
              <span className="footer-tagline__line footer-tagline__line--gold">
                {content.taglineLine2}
              </span>
            </h2>

            <div className="footer-card">
              <NewsletterForm />
            </div>
          </div>

          {/* ---- Link columns ---- */}
          <div className="footer-columns">
            {/* Desktop: four columns of 3 */}
            <nav className="footer-col footer-col--desktop" aria-label="Services">
              <h3 className="footer-col__title">Services</h3>
              <ul className="footer-col__list">
                {footerServices.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="footer-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="footer-col footer-col--desktop" aria-label="Projects">
              <h3 className="footer-col__title">Projects</h3>
              <ul className="footer-col__list">
                {projectLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="footer-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="footer-col footer-col--desktop" aria-label="Studio">
              <h3 className="footer-col__title">Studio</h3>
              <ul className="footer-col__list">
                {studioLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="footer-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="footer-col footer-col--contact footer-col--desktop">
              <h3 className="footer-col__title">Contact</h3>
              <address className="footer-contact__address">
                {site.address.line1}
                <br />
                {site.city} <span aria-hidden="true">|</span>{" "}
                <a href={site.phoneHref} className="footer-contact__link">
                  {site.phone}
                </a>
              </address>
              <a href={site.emailHref} className="footer-contact__link footer-contact__email">
                {site.email}
              </a>
              <p className="footer-contact__hours">{content.hours}</p>
              <ul className="footer-social">
                <li>
                  <Magnetic>
                    <a
                      href={site.social.instagram}
                      className="footer-social__link"
                      aria-label="Instagram"
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <InstagramIcon className="h-4 w-4" />
                      <span>Instagram</span>
                    </a>
                  </Magnetic>
                </li>
                <li>
                  <Magnetic>
                    <a
                      href={site.social.pinterest}
                      className="footer-social__link"
                      aria-label="Pinterest"
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <PinterestIcon className="h-4 w-4" />
                      <span>Pinterest</span>
                    </a>
                  </Magnetic>
                </li>
                <li>
                  <Magnetic>
                    <a
                      href={site.social.linkedin}
                      className="footer-social__link"
                      aria-label="LinkedIn"
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <LinkedInIcon className="h-4 w-4" />
                      <span>LinkedIn</span>
                    </a>
                  </Magnetic>
                </li>
              </ul>
            </div>

            {/* Mobile: accordions for Services / Projects / Studio */}
            <div className="footer-accordions">
              {[
                { title: "Services", links: footerServices },
                { title: "Projects", links: projectLinks },
                { title: "Studio", links: studioLinks },
              ].map(({ title, links }) => (
                <details key={title} className="footer-accordion">
                  <summary className="footer-accordion__summary">
                    <span className="footer-col__title">{title}</span>
                    <svg
                      className="footer-accordion__chevron"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 6l4 4 4-4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </summary>
                  <ul className="footer-col__list footer-accordion__list">
                    {links.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className="footer-link">
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
              <div className="footer-col footer-col--contact">
                <h3 className="footer-col__title">Contact</h3>
                <address className="footer-contact__address">
                  {site.address.line1}
                  <br />
                  {site.city} <span aria-hidden="true">|</span>{" "}
                  <a href={site.phoneHref} className="footer-contact__link">
                    {site.phone}
                  </a>
                </address>
                <a href={site.emailHref} className="footer-contact__link footer-contact__email">
                  {site.email}
                </a>
                <p className="footer-contact__hours">{content.hours}</p>
                <ul className="footer-social">
                  <li>
                    <a href={site.social.instagram} className="footer-social__link" aria-label="Instagram">
                      <InstagramIcon className="h-4 w-4" />
                      <span>Instagram</span>
                    </a>
                  </li>
                  <li>
                    <a href={site.social.pinterest} className="footer-social__link" aria-label="Pinterest">
                      <PinterestIcon className="h-4 w-4" />
                      <span>Pinterest</span>
                    </a>
                  </li>
                  <li>
                    <a href={site.social.linkedin} className="footer-social__link" aria-label="LinkedIn">
                      <LinkedInIcon className="h-4 w-4" />
                      <span>LinkedIn</span>
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* ---- Giant wordmark ---- */}
          <div className="footer-wordmark" ref={wordmarkWrapRef} role="img" aria-label={studioName}>
            <div ref={wordmarkFitRef} className="wordmark-fit" aria-hidden="true">
              {studioName}
            </div>
          </div>

          {/* ---- Legal row ---- */}
          <div className="footer-legal">
            <p className="footer-legal__copyright">
              © {year} {studioName}. All rights reserved.
            </p>
            <p className="footer-legal__developed">
              Developed by{" "}
              <a
                href="https://www.xploitstudios.com"
                className="footer-legal__developed-link"
                target="_blank"
                rel="noreferrer noopener"
              >
                Xploit Studios
              </a>
            </p>
            <div className="footer-legal__right">
              <nav className="footer-legal__links" aria-label="Legal">
                <Link href={content.newsletter.privacyHref} className="footer-link footer-legal__link">
                  Privacy Policy
                </Link>
                <span aria-hidden="true" className="footer-legal__sep">
                  |
                </span>
                <Link href={content.newsletter.termsHref} className="footer-link footer-legal__link">
                  Terms
                </Link>
              </nav>
              <button
                type="button"
                className="footer-top-button"
                onClick={scrollTop}
                aria-label="Back to top"
              >
                <ArrowIcon className="footer-top-button__icon" />
              </button>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

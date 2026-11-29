"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { footer as content } from "@/data/site";
import { newsletterSchema } from "@/lib/newsletter";
import { gsap } from "@/lib/gsap";
import { ArrowIcon } from "@/components/ui/ArrowIcon";

const STATUS_ID = "newsletter-status";
const EMAIL_ID = "newsletter-email";
const FIRST_NAME_ID = "newsletter-first-name";

const CONFETTI_COLORS = ["#b58a4f", "#c99a5b", "#e4c07f", "#8a6a38"];

/**
 * The footer subscribe form. Fully accessible: real labels, floating on
 * focus, required + validated email (blur and submit), a honeypot for bots,
 * an aria-live status line with reserved space, and idle / loading / success
 * / error states with zero layout shift.
 */
export function NewsletterForm() {
  const rootRef = useRef<HTMLFormElement>(null);
  const fieldsRef = useRef<HTMLDivElement>(null);
  const emailFieldRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const burstRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<SVGPathElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);

  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [error, setError] = useState<string | null>(null);

  const emailIsValid = useCallback((value: string) => {
    return newsletterSchema.safeParse({ email: value }).success;
  }, []);

  const shakeEmailField = useCallback(() => {
    const field = emailFieldRef.current;
    if (!field) return;
    gsap
      .timeline()
      .to(field, { x: -10, duration: 0.07, ease: "power1.inOut" })
      .to(field, { x: 9, duration: 0.07, ease: "power1.inOut" })
      .to(field, { x: -7, duration: 0.06, ease: "power1.inOut" })
      .to(field, { x: 5, duration: 0.06, ease: "power1.inOut" })
      .to(field, { x: 0, duration: 0.18, ease: "elastic.out(1.1, 0.4)" });
  }, []);

  const burstConfetti = useCallback(() => {
    const burst = burstRef.current;
    const root = rootRef.current;
    const button = buttonRef.current;
    if (!burst || !root || !button) return;

    const rootBox = root.getBoundingClientRect();
    const buttonBox = button.getBoundingClientRect();
    const originX = buttonBox.left + buttonBox.width / 2 - rootBox.left;
    const originY = buttonBox.top + buttonBox.height / 2 - rootBox.top;

    for (let i = 0; i < 24; i += 1) {
      const dot = document.createElement("span");
      dot.className = "newsletter-confetti-dot";
      const size = 4 + Math.random() * 4;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      dot.style.borderRadius = i % 4 === 3 ? "1px" : "50%";
      burst.appendChild(dot);

      const angle = Math.random() * Math.PI * 2;
      const distance = 60 + Math.random() * 130;
      gsap.fromTo(
        dot,
        { x: originX, y: originY, opacity: 1, scale: 0.6 + Math.random() * 0.7, rotation: 0 },
        {
          x: originX + Math.cos(angle) * distance,
          y: originY + Math.sin(angle) * distance * 0.9 - 30,
          opacity: 0,
          scale: 0.15 + Math.random() * 0.4,
          rotation: 180 + Math.random() * 240,
          duration: 0.9 + Math.random() * 0.7,
          ease: "power2.out",
          onComplete: () => dot.remove(),
        },
      );
    }
  }, []);

  const showSuccess = useCallback(() => {
    setStatus("success");
    setError(null);

    const fields = fieldsRef.current;
    const success = successRef.current;
    const check = checkRef.current;

    if (fields && success && check) {
      const tl = gsap.timeline();
      tl.to(fields, { autoAlpha: 0, y: -10, duration: 0.35, ease: "soft" }, 0)
        .set(success, { visibility: "visible" }, 0.15)
        .fromTo(
          success,
          { autoAlpha: 0, y: 16 },
          { autoAlpha: 1, y: 0, duration: 0.55, ease: "soft" },
          0.2,
        )
        .fromTo(
          check,
          { drawSVG: "0%" },
          { drawSVG: "100%", duration: 0.65, ease: "power2.out" },
          0.35,
        );
    }

    burstConfetti();
  }, [burstConfetti]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (status === "loading" || status === "success") return;

      const form = event.currentTarget;
      const data = new FormData(form);
      const email = String(data.get("email") ?? "").trim();

      if (!emailIsValid(email)) {
        setError(content.newsletter.error);
        shakeEmailField();
        const statusEl = statusRef.current;
        if (statusEl) {
          gsap.fromTo(statusEl, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4 });
        }
        emailFieldRef.current?.querySelector("input")?.focus();
        return;
      }

      setError(null);
      setStatus("loading");

      try {
        const response = await fetch("/api/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: String(data.get("firstName") ?? "").trim(),
            email,
            company: String(data.get("company") ?? ""),
          }),
        });

        if (!response.ok) {
          setStatus("idle");
          setError(content.newsletter.error);
          shakeEmailField();
          return;
        }

        showSuccess();
      } catch {
        setStatus("idle");
        setError(content.newsletter.error);
        shakeEmailField();
      }
    },
    [emailIsValid, setError, showSuccess, shakeEmailField, status],
  );

  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLInputElement>) => {
      if (status !== "idle") return;
      const value = event.target.value.trim();
      if (value.length > 0 && !emailIsValid(value)) {
        setError(content.newsletter.error);
      } else if (value.length > 0) {
        setError(null);
      }
    },
    [emailIsValid, status],
  );

  const message = error ?? (status === "success" ? content.newsletter.success : "");

  return (
    <form
      ref={rootRef}
      className="newsletter-form"
      onSubmit={handleSubmit}
      noValidate
      aria-label="Newsletter signup"
    >
      {/* Fields + absolutely positioned success check, in one fixed footprint. */}
      <div className="newsletter-stage">
        <div ref={fieldsRef} className="newsletter-fields" aria-hidden={status === "success"}>
          <div className="field">
            <input
              id={FIRST_NAME_ID}
              name="firstName"
              type="text"
              className="newsletter-input"
              placeholder=" "
              autoComplete="given-name"
              maxLength={80}
              disabled={status !== "idle"}
            />
            <label htmlFor={FIRST_NAME_ID} className="newsletter-label">
              {content.newsletter.labels.firstName}
            </label>
            <span className="field__underline" aria-hidden="true" />
          </div>

          <div ref={emailFieldRef} className="field field--email" data-error={error ? "true" : undefined}>
            <input
              id={EMAIL_ID}
              name="email"
              type="email"
              required
              className="newsletter-input"
              placeholder=" "
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              disabled={status !== "idle"}
              aria-invalid={error ? true : undefined}
              aria-describedby={STATUS_ID}
              onBlur={handleBlur}
            />
            <label htmlFor={EMAIL_ID} className="newsletter-label">
              {content.newsletter.labels.email}
            </label>
            <span className="field__underline" aria-hidden="true" />
          </div>
        </div>

        {/* Honeypot: invisible to humans, irresistible to bots. */}
        <div className="newsletter-honeypot" aria-hidden="true">
          <label htmlFor="newsletter-company">Company</label>
          <input id="newsletter-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <div ref={successRef} className="newsletter-success" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="44" height="44" fill="none">
            <path
              ref={checkRef}
              d="M12 25.5l8.5 8.5L37 15"
              stroke="#b58a4f"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <div className="newsletter-form-foot">
        <button
          ref={buttonRef}
          type="submit"
          className={`newsletter-submit${status === "loading" ? " is-loading" : ""}`}
          disabled={status !== "idle"}
          aria-busy={status === "loading"}
        >
          <span className="newsletter-submit__label">{content.newsletter.button}</span>
          <span className="newsletter-submit__circle" aria-hidden="true">
            <ArrowIcon className="newsletter-submit__arrow" />
          </span>
        </button>
        <p className="newsletter-consent">
          {content.newsletter.consentPrefix}{" "}
          <Link href={content.newsletter.consentHref} className="newsletter-consent__link">
            {content.newsletter.consentLinkLabel}
          </Link>
          .
        </p>
      </div>

      <p
        ref={statusRef}
        id={STATUS_ID}
        className={`newsletter-status${error ? " is-error" : ""}${status === "success" ? " is-success" : ""}`}
        role="status"
        aria-live="polite"
      >
        {message}
      </p>

      <div ref={burstRef} className="newsletter-burst" aria-hidden="true" />
    </form>
  );
}

import { expect, test, type Page } from "@playwright/test";

const eyebrow = "Welcome to Eden Interiors";
const headline = "Design with intention. Live with ease.";
const line1 = "Design with intention.";
const line2 = "Live with ease.";
const paragraph1 =
  "Great interiors are not about more. They are about the right things, placed with care. We combine clean modern lines, natural materials and thoughtful lighting to create spaces that feel calm, look timeless and work for the way you actually live.";
const paragraph2 =
  "From the first sketch to the final styling, we handle every detail so you can enjoy the result without the stress of the process.";
const label = "Discover our approach";

const browserErrors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
  });
});
test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page)).toEqual([]);
});

async function waitForIntro(page: Page) {
  await expect(page.locator("[data-intro]")).toBeHidden();
}

async function revealSection(page: Page) {
  await page.locator("[data-home-intro]").scrollIntoViewIfNeeded();
}

const section = (page: Page) => page.locator("[data-home-intro]");

/** Server text with comment seams and tags removed, apostrophes normalised. */
function visibleText(html: string): string {
  return html.replace(/<!--.*?-->/g, "").replace(/<[^>]*>/g, "").replace(/&#x27;/g, "'");
}

test.describe("introduction content and layout", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("renders the exact copy, stats and destination", async ({ page, request }) => {
    const response = await request.get("/");
    const text = visibleText(await response.text());
    for (const copy of [eyebrow, paragraph1, paragraph2]) {
      expect(text).toContain(copy);
    }
    // The two colour runs are interrupted by the photo pills in the markup.
    for (const part of ["Design", "with intention.", "Live", "with ease."]) {
      expect(text).toContain(part);
    }

    await page.goto("/");
    await waitForIntro(page);
    const intro = section(page);
    await intro.scrollIntoViewIfNeeded();
    await expect(intro.getByText(eyebrow)).toBeVisible();
    await expect(intro.getByRole("heading", { level: 2, name: headline })).toBeVisible();
    await expect(intro.getByText(paragraph1)).toBeVisible();
    await expect(intro.getByText(paragraph2)).toBeVisible();

    // Both calls to action link to the about page, and the image card wears
    // the same copy as a small pill label.
    const links = intro.getByRole("link", { name: label });
    await expect(links).toHaveCount(2);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute("href", "/studio/about");
    }
    await expect(intro.locator(".home-intro__image-label")).toHaveText(label);

    // Placeholder stats: "[XX]+" and "[XX]", with their labels.
    await expect(intro.locator("[data-count-number]")).toHaveText(["[XX]", "[XX]"]);
    await expect(intro.locator("[data-count-suffix]")).toHaveText("+");
    await expect(intro.locator(".home-intro__stat-label")).toHaveText([
      "projects completed",
      "years of experience",
    ]);
  });

  test("desktop: eyebrow hairlines, oversized headline and inline photo pills", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      const style = (selector: string) => getComputedStyle(root.querySelector(selector)!);
      const shell = rect(".shell");
      const shellStyle = style(".shell");
      const pad = parseFloat(shellStyle.paddingLeft);
      const eyebrowStyle = style(".home-intro__eyebrow");
      const headStyle = style(".home-intro__headline");
      const lineTwo = style(".home-intro__line--gold");
      const pill = rect(".home-intro__pill");
      const pillStyle = style(".home-intro__pill");
      return {
        shellLeft: shell.left + pad,
        shellRight: shell.right - pad,
        eyebrowBottom: rect(".home-intro__eyebrow").bottom,
        eyebrowSize: eyebrowStyle.fontSize,
        eyebrowTracking: parseFloat(eyebrowStyle.letterSpacing),
        eyebrowTransform: eyebrowStyle.textTransform,
        eyebrowColor: eyebrowStyle.color,
        hairLeft: rect(".home-intro__hairline").left,
        hairHeight: rect(".home-intro__hairline").height,
        hairRight: root.querySelectorAll(".home-intro__hairline")[1]!.getBoundingClientRect().right,
        headlineTop: rect(".home-intro__headline").top,
        headlineBottom: rect(".home-intro__headline").bottom,
        headSize: parseFloat(headStyle.fontSize),
        headLineHeight: parseFloat(headStyle.lineHeight),
        headTracking: parseFloat(headStyle.letterSpacing),
        headTransform: headStyle.textTransform,
        headFamily: headStyle.fontFamily,
        lineOneColor: style(".home-intro__line").color,
        lineTwoColor: lineTwo.color,
        lineCount: root.querySelectorAll(".home-intro__line").length,
        bentoTop: rect(".home-intro__bento").top,
        pillWidth: pill.width,
        pillHeight: pill.height,
        pillRadius: pillStyle.borderRadius,
        pillCount: root.querySelectorAll("[data-intro-pill]").length,
      };
    });

    // Hairlines run from the container edges to the centred caps.
    expect(metrics.hairLeft).toBeCloseTo(metrics.shellLeft, 0);
    expect(metrics.hairRight).toBeCloseTo(metrics.shellRight, 0);
    expect(metrics.hairHeight).toBe(1);
    expect(metrics.eyebrowSize).toBe("13px");
    expect(metrics.eyebrowTracking).toBeCloseTo(1.04, 1); // 0.08em
    expect(metrics.eyebrowTransform).toBe("uppercase");
    expect(metrics.eyebrowColor).toBe("rgb(138, 127, 114)");
    expect(metrics.headlineTop - metrics.eyebrowBottom).toBeCloseTo(40, 0);

    // The headline is Urbanist, uppercase, tight-leaded and tightly tracked.
    expect(metrics.headFamily.toLowerCase()).toContain("urbanist");
    expect(metrics.headSize).toBeCloseTo(120.96, 0); // 8.4vw at 1440
    expect(metrics.headLineHeight).toBeCloseTo(120.96 * 0.98, 0);
    expect(metrics.headTracking).toBeCloseTo(-120.96 * 0.03, 0);
    expect(metrics.headTransform).toBe("uppercase");
    expect(metrics.lineCount).toBe(2);
    expect(metrics.lineOneColor).toBe("rgb(23, 21, 19)");
    expect(metrics.lineTwoColor).toBe("rgb(134, 98, 43)"); // #86622b
    expect(metrics.bentoTop - metrics.headlineBottom).toBeCloseTo(72, 0);

    // Two capsule photo pills: 0.8em × 1.7em, fully rounded.
    expect(metrics.pillCount).toBe(2);
    expect(metrics.pillHeight).toBeCloseTo(120.96 * 0.8, 0);
    expect(metrics.pillWidth).toBeCloseTo(120.96 * 1.7, 0);
    expect(Number.parseFloat(metrics.pillRadius)).toBeGreaterThanOrEqual(metrics.pillHeight / 2);

    // Pills are decorative: hidden from assistive tech, empty alt text.
    const pillSemantics = await section(page).evaluate((root) => {
      const pills = [...root.querySelectorAll("[data-intro-pill]")];
      return pills.map((pill) => ({
        hidden: pill.getAttribute("aria-hidden"),
        alt: pill.querySelector("img")?.getAttribute("alt"),
      }));
    });
    for (const pill of pillSemantics) {
      expect(pill.hidden).toBe("true");
      expect(pill.alt).toBe("");
    }

    // The second line reads as the gold line: it holds "Live" and "with ease."
    await expect(section(page).locator(".home-intro__line--gold")).toHaveText("Live with ease.");
    await expect(section(page).locator(".home-intro__line").first()).toHaveText("Design with intention.");
  });

  test("bento grid: 12 columns, 24px gutters and the four modules", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      const style = (selector: string) => getComputedStyle(root.querySelector(selector)!);
      const shell = rect(".shell");
      const pad = parseFloat(style(".shell").paddingLeft);
      const bento = style(".home-intro__bento");
      const columns = bento.gridTemplateColumns.split(" ").filter(Boolean).length;
      const gaps = parseFloat(bento.columnGap);
      const contentWidth = shell.width - pad * 2;
      const columnWidth = (contentWidth - gaps * 11) / 12;
      return {
        columns,
        gaps,
        rows: bento.gridTemplateColumns,
        contentWidth,
        columnWidth,
        shellLeft: shell.left + pad,
        shellRight: shell.right - pad,
        a: rect(".home-intro__card--image"),
        aClipRadius: style(".home-intro__card-clip").borderRadius,
        b: rect(".home-intro__card--text"),
        bFill: style(".home-intro__card--text .home-intro__card-clip").backgroundColor,
        bPadding: style(".home-intro__text-grid").padding,
        p1: style(".home-intro__p1"),
        p2: style(".home-intro__p2"),
        pillBtn: style(".home-intro__pill-btn"),
        pillBtnRadius: style(".home-intro__pill-btn").borderRadius,
        pillCircle: rect(".home-intro__pill-btn-circle"),
        pillCircleFill: style(".home-intro__pill-btn-circle").backgroundColor,
        c: rect(".home-intro__stat--gold"),
        cFill: style(".home-intro__stat--gold .home-intro__card-clip").backgroundColor,
        cPadding: style(".home-intro__stat--gold .home-intro__card-clip").padding,
        cValue: rect(".home-intro__stat--gold .home-intro__stat-value"),
        cValueStyle: style(".home-intro__stat--gold .home-intro__stat-value"),
        cLabel: style(".home-intro__stat--gold .home-intro__stat-label"),
        d: rect(".home-intro__stat--espresso"),
        dFill: style(".home-intro__stat--espresso .home-intro__card-clip").backgroundColor,
        dValue: rect(".home-intro__stat--espresso .home-intro__stat-value"),
        dValueColor: style(".home-intro__stat--espresso .home-intro__stat-value").color,
        dLabel: style(".home-intro__stat--espresso .home-intro__stat-label"),
      };
    });

    const columnWidth = metrics.columnWidth;
    const span = (cols: number) => columnWidth * cols + metrics.gaps * (cols - 1);

    expect(metrics.columns).toBe(12);
    expect(metrics.gaps).toBe(24);

    // A — columns 1-4, both rows.
    expect(metrics.a.left).toBeCloseTo(metrics.shellLeft, 0);
    expect(metrics.a.width).toBeCloseTo(span(4), 0);
    // B — columns 5-12, row 1.
    expect(metrics.b.left).toBeCloseTo(metrics.shellLeft + span(4) + 24, 0);
    expect(metrics.b.right).toBeCloseTo(metrics.shellRight, 0);
    expect(metrics.b.top).toBeCloseTo(metrics.a.top, 0);
    // A spans both rows, so its bottom meets the stat cards' bottom.
    expect(metrics.b.bottom + 24).toBeCloseTo(metrics.c.top, 0);
    expect(metrics.a.bottom).toBeCloseTo(metrics.c.bottom, 0);
    // C — columns 5-8, D — columns 9-12, both row 2.
    expect(metrics.c.width).toBeCloseTo(span(4), 0);
    expect(metrics.d.left).toBeCloseTo(metrics.shellLeft + span(8) + 24, 0);
    expect(metrics.d.right).toBeCloseTo(metrics.shellRight, 0);
    expect(metrics.d.top).toBeCloseTo(metrics.c.top, 0);

    // Rounded modules.
    expect(metrics.aClipRadius).toBe("28px");
    expect(Number.parseFloat(metrics.cPadding)).toBe(36);

    // Card B: cream-deep, 40px padding, 22/34 lead and 16/28 support copy.
    expect(metrics.bFill).toBe("rgb(248, 228, 201)");
    expect(metrics.bPadding).toBe("40px");
    expect(metrics.p1.fontSize).toBe("22px");
    expect(metrics.p1.lineHeight).toBe("34px");
    expect(metrics.p1.color).toBe("rgb(23, 21, 19)");
    expect(metrics.p2.fontSize).toBe("16px");
    expect(metrics.p2.lineHeight).toBe("28px");
    expect(metrics.p2.color).toBe("rgb(138, 127, 114)");

    // The ink pill button with its gold arrow circle.
    expect(metrics.pillBtn.backgroundColor).toBe("rgb(23, 21, 19)");
    expect(Number.parseFloat(metrics.pillBtnRadius)).toBeGreaterThanOrEqual(999);
    expect(metrics.pillCircle.width).toBe(40);
    expect(metrics.pillCircle.height).toBe(40);
    expect(metrics.pillCircleFill).toBe("rgb(181, 138, 79)");

    // Stat cards: same size, same padding, values on the same baseline.
    expect(metrics.cFill).toBe("rgb(181, 138, 79)");
    expect(metrics.dFill).toBe("rgb(42, 39, 35)");
    expect(metrics.c.width).toBeCloseTo(metrics.d.width, 0);
    expect(metrics.c.height).toBeCloseTo(metrics.d.height, 0);
    expect(metrics.c.height).toBeGreaterThanOrEqual(280);
    expect(metrics.cValueStyle.fontSize).toBe("96px");
    expect(metrics.cValueStyle.fontFamily.toLowerCase()).toContain("urbanist");
    expect(metrics.cValueStyle.color).toBe("rgb(23, 21, 19)");
    expect(metrics.cLabel.fontSize).toBe("15px");
    expect(metrics.dValueColor).toBe("rgb(181, 138, 79)");
    expect(metrics.dLabel.fontSize).toBe("15px");
    expect(metrics.dLabel.color).toBe("rgba(255, 241, 223, 0.7)");
    expect(metrics.cValue.bottom).toBeCloseTo(metrics.dValue.bottom, 0);
    expect(metrics.cValue.top).toBeCloseTo(metrics.dValue.top, 0);
  });

  test("image card A: notched corner, gold dial and the blurred pill label", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const frame = root.querySelector<HTMLElement>(".home-intro__image-frame")!;
      const notch = root.querySelector<HTMLElement>("[data-intro-notch]")!;
      const disc = root.querySelector<HTMLElement>("[data-intro-notch-disc]")!;
      const card = root.querySelector<HTMLElement>(".home-intro__card--image")!;
      const imageLabel = root.querySelector<HTMLElement>(".home-intro__image-label")!;
      const cardRect = card.getBoundingClientRect();
      return {
        mask: getComputedStyle(frame).maskImage || getComputedStyle(frame).webkitMaskImage,
        notchWidth: notch.getBoundingClientRect().width,
        notchHeight: notch.getBoundingClientRect().height,
        notchRightGap: notch.getBoundingClientRect().right - cardRect.right,
        notchBottomGap: notch.getBoundingClientRect().bottom - cardRect.bottom,
        discFill: getComputedStyle(disc).backgroundColor,
        discRadius: getComputedStyle(disc).borderRadius,
        arrowCount: disc.querySelectorAll("svg").length,
        srLabel: notch.querySelector(".sr-only")?.textContent,
        href: notch.getAttribute("href"),
        labelLeft: imageLabel.getBoundingClientRect().left - cardRect.left,
        labelBottom: cardRect.bottom - imageLabel.getBoundingClientRect().bottom,
        labelBlur: getComputedStyle(imageLabel).backdropFilter,
        cursor: card.getAttribute("data-cursor"),
        imgVisible: !!frame.querySelector("img"),
      };
    });

    // A 28px concave notch cut with a radial-gradient mask.
    expect(metrics.mask).toContain("radial-gradient");
    expect(metrics.mask).toContain("28px");
    // The 72px gold dial is seated at the corner, ink arrow aboard.
    expect(metrics.notchWidth).toBe(72);
    expect(metrics.notchHeight).toBe(72);
    expect(metrics.discFill).toBe("rgb(181, 138, 79)");
    expect(metrics.arrowCount).toBe(1);
    expect(metrics.srLabel).toBe(label);
    expect(metrics.href).toBe("/studio/about");
    // Small pill label at the bottom-left on a cream-blurred ground.
    expect(metrics.labelLeft).toBeLessThan(40);
    expect(metrics.labelBottom).toBeLessThan(40);
    expect(metrics.labelBlur).toContain("blur(14px)");
    // The cursor follower reads "Discover" over this card.
    expect(metrics.cursor).toBe("Discover");
    expect(metrics.imgVisible).toBe(true);
    // The dial sits in the notch: tucked into the corner, clear of its edges.
    expect(metrics.notchRightGap).toBeGreaterThan(0);
    expect(metrics.notchBottomGap).toBeGreaterThan(0);
    expect(metrics.notchRightGap).toBeLessThanOrEqual(36);
  });
});

test.describe("introduction motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
  test.setTimeout(60_000);

  test("headline words rise from masks while the photo pills unfurl", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    // Before entering: the words wait below their masks and the pills are closed.
    const before = await section(page).evaluate((root) => {
      const word = root.querySelector<HTMLElement>(".home-intro__headline .split-word");
      return {
        wordY: word ? new DOMMatrixReadOnly(getComputedStyle(word).transform).m42 : null,
        pillWidths: [...root.querySelectorAll("[data-intro-pill]")].map(
          (pill) => (pill as HTMLElement).getBoundingClientRect().width,
        ),
      };
    });
    expect(before.wordY).not.toBe(0);
    for (const width of before.pillWidths) expect(width).toBe(0);

    await revealSection(page);

    // Words land, pills open to 1.7em with their images settled.
    const settled = () =>
      section(page).evaluate((root) => {
        const mat = (el: Element) => {
          const t = getComputedStyle(el).transform;
          return t === "none" ? new DOMMatrixReadOnly() : new DOMMatrixReadOnly(t);
        };
        const words = [...root.querySelectorAll<HTMLElement>(".home-intro__headline .split-word")];
        const img = root.querySelector<HTMLElement>("[data-intro-pill] img");
        return {
          words: words.length,
          settled: words.filter((word) => Math.abs(mat(word).m42) < 0.5).length,
          pillWidths: [...root.querySelectorAll<HTMLElement>("[data-intro-pill]")].map((pill) =>
            Math.round(pill.getBoundingClientRect().width),
          ),
          imgScale: img ? mat(img).a : null,
        };
      });

    await expect
      .poll(async () => {
        const state = await settled();
        return state.words >= 6 && state.settled === state.words && state.pillWidths.every((w) => w > 150);
      }, { timeout: 15_000 })
      .toBe(true);

    const state = await settled();
    expect(state.words).toBeGreaterThanOrEqual(6);
    expect(state.settled).toBe(state.words);
    for (const width of state.pillWidths) expect(width).toBeCloseTo(205.6, 0);

    // The images settle from their 1.4 over-scale.
    expect(state.imgScale).not.toBeNull();
    expect(state.imgScale as number).toBeCloseTo(1, 1);
  });

  test("hovering a photo pill expands it to 2.4em", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);
    await expect
      .poll(() => section(page).evaluate((root) =>
        Math.round(root.querySelector<HTMLElement>("[data-intro-pill]")!.getBoundingClientRect().width)))
      .toBeGreaterThan(150);

    const pill = section(page).locator("[data-intro-pill]").first();
    const box = await pill.boundingBox();
    if (!box) throw new Error("pill is missing");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const headSize = parseFloat(getComputedStyle(document.querySelector(".home-intro__headline")!).fontSize);
            const width = document.querySelector<HTMLElement>("[data-intro-pill]")!.getBoundingClientRect().width;
            return width / headSize; // hover expands the pill to 2.4em
          }),
        { timeout: 5000 },
      )
      .toBeCloseTo(2.4, 1);
  });

  test("paragraph one fills word by word across the viewport", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    // The scrub waits: every word starts dimmed to 0.2.
    await expect
      .poll(() => section(page).evaluate((root) => {
        const words = [...root.querySelectorAll<HTMLElement>(".home-intro__p1 .split-word")];
        return words.length > 5 && words.every((word) => Math.abs(Number(getComputedStyle(word).opacity) - 0.2) < 0.01);
      }))
      .toBe(true);

    // Scroll past the card: the fill completes across the range.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(() => section(page).evaluate((root) => {
        const words = [...root.querySelectorAll<HTMLElement>(".home-intro__p1 .split-word")];
        return words.every((word) => Number(getComputedStyle(word).opacity) > 0.99);
      }), { timeout: 15_000 })
      .toBe(true);
  });

  test("bento cards arrive staggered from their own directions", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    // Waiting off-screen: hidden behind their rounded clip reveals.
    const before = await section(page).evaluate((root) => {
      const cards = [...root.querySelectorAll<HTMLElement>("[data-intro-card]")];
      return cards.map((card) => ({
        opacity: getComputedStyle(card).opacity,
        clip: getComputedStyle(card.querySelector<HTMLElement>("[data-intro-clip]")!).clipPath,
      }));
    });
    for (const card of before) {
      expect(card.opacity).toBe("0");
      expect(card.clip).not.toBe("none");
    }

    await revealSection(page);

    await expect
      .poll(() => section(page).evaluate((root) => {
        const cards = [...root.querySelectorAll<HTMLElement>("[data-intro-card]")];
        return cards.map((card) => {
          const t = getComputedStyle(card).transform;
          const m = t === "none" ? new DOMMatrixReadOnly() : new DOMMatrixReadOnly(t);
          return {
            opacity: Number(getComputedStyle(card).opacity),
            x: Math.round(m.m41),
            y: Math.round(m.m42),
            clip: getComputedStyle(card.querySelector<HTMLElement>("[data-intro-clip]")!).clipPath,
          };
        });
      }), { timeout: 15_000 })
      .toEqual([
        { opacity: 1, x: 0, y: 0, clip: "none" },
        { opacity: 1, x: 0, y: 0, clip: "none" },
        { opacity: 1, x: 0, y: 0, clip: "none" },
        { opacity: 1, x: 0, y: 0, clip: "none" },
      ]);
  });

  test("stats fill in from zero and the plus pops in last", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    // Below the fold, the placeholders wait at zero with the plus hidden.
    const numbers = section(page).locator("[data-count-number]");
    const suffixes = section(page).locator("[data-count-suffix]");
    await expect(numbers.first()).toHaveText("0");
    await expect(suffixes.first()).toHaveCSS("opacity", "0");

    await section(page).locator(".home-intro__stat--gold").scrollIntoViewIfNeeded();

    await expect.poll(async () => numbers.first().textContent(), { timeout: 15_000 }).toBe("[XX]");
    await expect.poll(async () => numbers.nth(1).textContent(), { timeout: 15_000 }).toBe("[XX]");
    await expect(suffixes.first()).toHaveCSS("opacity", "1");
    await expect(numbers).toHaveText(["[XX]", "[XX]"]);
  });

  test("the notch dial spins, the image parallaxes, cards lift on hover", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    // The dial turns continuously.
    const spin = section(page).locator("[data-intro-notch-disc]");
    const angleOf = () => spin.evaluate((el) => {
      const t = getComputedStyle(el).transform;
      const m = t === "none" ? new DOMMatrixReadOnly() : new DOMMatrixReadOnly(t);
      return Math.round(Math.atan2(m.b, m.a) * 1000);
    });
    const first = await angleOf();
    await page.waitForTimeout(500);
    const second = await angleOf();
    expect(second).not.toBe(first);

    // The inner image scrubs through the frame.
    const shiftOf = () => section(page).evaluate((root) => {
      const t = getComputedStyle(root.querySelector("[data-parallax-media]")!).transform;
      return t === "none" ? 0 : new DOMMatrixReadOnly(t).m42;
    });
    const beforeShift = await shiftOf();
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(400);
    const afterShift = await shiftOf();
    expect(afterShift).not.toBeCloseTo(beforeShift, 1);

    // Cards lift 6px under the cursor.
    const card = section(page).locator(".home-intro__stat--gold");
    const box = await card.boundingBox();
    if (!box) throw new Error("stat card is missing");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect
      .poll(() => card.evaluate((el) => {
        const t = getComputedStyle(el).transform;
        return t === "none" ? 0 : -new DOMMatrixReadOnly(t).m42;
      }), { timeout: 5000 })
      .toBeCloseTo(6, 0);
  });
});

test.describe("introduction on mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });

  test("stacks a single column in the order A, B, C, D", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      const headStyle = getComputedStyle(root.querySelector(".home-intro__headline")!);
      return {
        a: rect(".home-intro__card--image"),
        b: rect(".home-intro__card--text"),
        c: rect(".home-intro__stat--gold"),
        d: rect(".home-intro__stat--espresso"),
        pillHeight: rect("[data-intro-pill]").height,
        headSize: parseFloat(headStyle.fontSize),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

    // One column, in the order A, B, C, D.
    expect(metrics.a.top).toBeLessThan(metrics.b.top);
    expect(metrics.b.top).toBeLessThan(metrics.c.top);
    expect(metrics.c.top).toBeLessThan(metrics.d.top);
    expect(metrics.a.left).toBeCloseTo(metrics.b.left, 0);
    expect(metrics.a.width).toBeCloseTo(metrics.d.width, 0);
    // A drops to a 4:3 landscape crop.
    expect(metrics.a.width / metrics.a.height).toBeCloseTo(4 / 3, 1);
    // 44px headline with 0.7em pills.
    expect(metrics.headSize).toBe(44);
    expect(metrics.pillHeight).toBeCloseTo(44 * 0.7, 0);
    expect(metrics.overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("introduction without JavaScript", () => {
  test.use({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });

  test("keeps all copy, stats and photography visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2, name: headline })).toBeVisible();
    await expect(page.getByText(paragraph1)).toBeVisible();
    await expect(page.getByText(paragraph2)).toBeVisible();
    const links = page.getByRole("link", { name: label });
    await expect(links.first()).toBeVisible();
    await expect(links.first()).toHaveAttribute("href", "/studio/about");
    await expect(page.locator("[data-count-number]")).toHaveText(["[XX]", "[XX]"]);
    await expect(page.locator(".home-intro__image-frame img")).toBeVisible();
    await expect(page.locator("[data-intro-pill] img").first()).toBeVisible();
  });
});

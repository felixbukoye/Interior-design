import { expect, test, type Page } from "@playwright/test";

const eyebrow = "Our approach";
const headline = "Why clients choose Eden Interiors";

const cards = [
  {
    title: "Design-led, detail-obsessed.",
    description: "Every material, joint and fixture is chosen deliberately.",
  },
  {
    title: "One accountable team.",
    description: "Concept, procurement, joinery and installation under one roof.",
  },
  {
    title: "Transparent from day one.",
    description: "Clear timelines, honest budgets and regular updates.",
  },
  {
    title: "Built to last.",
    description: "Quality materials and craftsmanship that age gracefully.",
  },
];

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

const section = (page: Page) => page.locator("[data-home-approach]");

/** Scroll the cards into view and wait out their entrance. */
async function revealSection(page: Page) {
  await section(page).locator("[data-approach-cards]").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      section(page).evaluate((root) => {
        const card = root.querySelector<HTMLElement>("[data-approach-card]");
        const stroke = root.querySelector<SVGGeometryElement>("[data-approach-icon] > *");
        if (!card || !stroke) return false;
        return getComputedStyle(card).opacity === "1" && getComputedStyle(stroke).strokeDashoffset === "0px";
      }),
    )
    .toBe(true);
}

/** Server text with comment seams and tags removed, apostrophes normalised. */
function visibleText(html: string): string {
  return html.replace(/<!--.*?-->/g, "").replace(/<[^>]*>/g, "").replace(/&#x27;/g, "'");
}

test.describe("our approach content and layout", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("renders the exact copy", async ({ page, request }) => {
    const response = await request.get("/");
    const text = visibleText(await response.text());
    expect(text).toContain(eyebrow);
    expect(text).toContain(headline);
    for (const card of cards) {
      expect(text).toContain(card.title);
      expect(text).toContain(card.description);
    }

    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);
    const approach = section(page);
    await expect(approach.getByText(eyebrow)).toBeVisible();
    await expect(approach.getByRole("heading", { level: 2, name: headline })).toBeVisible();
    for (const card of cards) {
      await expect(approach.getByRole("heading", { level: 3, name: card.title })).toBeVisible();
      await expect(approach.getByText(card.description)).toBeVisible();
    }
  });

  test("centred head: muted eyebrow, cream headline and a 56px gap to the cards", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const head = root.querySelector<HTMLElement>(".home-approach__head")!;
      const eyebrowEl = root.querySelector<HTMLElement>("[data-approach-eyebrow]")!;
      const title = root.querySelector<HTMLElement>("[data-approach-title]")!;
      const cardsEl = root.querySelector<HTMLElement>("[data-approach-cards]")!;
      return {
        background: getComputedStyle(root).backgroundImage,
        padding: getComputedStyle(root).paddingTop,
        textAlign: getComputedStyle(head).textAlign,
        eyebrowColor: getComputedStyle(eyebrowEl).color,
        titleColor: getComputedStyle(title).color,
        titleUnderEyebrow: title.getBoundingClientRect().top - eyebrowEl.getBoundingClientRect().bottom,
        headToCards: cardsEl.getBoundingClientRect().top - head.getBoundingClientRect().bottom,
      };
    });

    expect(metrics.background).not.toBe("none");
    expect(metrics.padding).toBe("120px");
    expect(metrics.textAlign).toBe("center");
    expect(metrics.eyebrowColor).toBe("rgba(255, 241, 223, 0.62)");
    expect(metrics.titleColor).toBe("rgb(255, 241, 223)");
    expect(metrics.titleUnderEyebrow).toBeGreaterThan(0);
    expect(metrics.headToCards).toBeCloseTo(56, 0);
  });

  test("four dark cards with hairline borders and stacked icon, title, description", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const layout = await section(page).evaluate((root) => {
      const cardsEl = root.querySelector<HTMLElement>("[data-approach-cards]")!;
      const cards = [...root.querySelectorAll<HTMLElement>("[data-approach-card]")];
      return {
        gap: getComputedStyle(cardsEl).gap,
        columns: getComputedStyle(cardsEl).gridTemplateColumns.split(" ").length,
        cards: cards.map((card) => {
          const icon = card.querySelector<HTMLElement>("[data-approach-icon]")!;
          const title = card.querySelector<HTMLElement>("[data-approach-name]")!;
          const desc = card.querySelector<HTMLElement>("[data-approach-desc]")!;
          return {
            background: getComputedStyle(card).backgroundColor,
            borderWidth: getComputedStyle(card).borderTopWidth,
            borderColor: getComputedStyle(card).borderTopColor,
            radius: getComputedStyle(card).borderRadius,
            padding: getComputedStyle(card).paddingLeft,
            iconWidth: icon.getBoundingClientRect().width,
            iconHeight: icon.getBoundingClientRect().height,
            iconColor: getComputedStyle(icon).color,
            iconToTitle: title.getBoundingClientRect().top - icon.getBoundingClientRect().bottom,
            titleSize: getComputedStyle(title).fontSize,
            titleColor: getComputedStyle(title).color,
            titleToDesc: desc.getBoundingClientRect().top - title.getBoundingClientRect().bottom,
            descSize: getComputedStyle(desc).fontSize,
            descLine: getComputedStyle(desc).lineHeight,
            descColor: getComputedStyle(desc).color,
            // Icons are thin strokes, not fills.
            stroked: [...icon.querySelectorAll<SVGGeometryElement>("*")].every(
              (el) => getComputedStyle(el).fill === "none" && parseFloat(getComputedStyle(el).strokeWidth) <= 2,
            ),
          };
        }),
      };
    });

    expect(layout.columns).toBe(4);
    expect(layout.gap).toBe("24px");
    expect(layout.cards).toHaveLength(4);
    for (const card of layout.cards) {
      expect(card.background).toBe("rgb(53, 48, 42)");
      expect(card.borderWidth).toBe("1px");
      expect(card.borderColor).toBe("rgba(255, 255, 255, 0.08)");
      expect(card.radius).toBe("6px");
      expect(card.padding).toBe("32px");
      expect(card.iconWidth).toBe(56);
      expect(card.iconHeight).toBe(56);
      expect(card.iconColor).toBe("rgb(181, 138, 79)");
      expect(card.iconToTitle).toBeCloseTo(28, 0);
      expect(card.titleSize).toBe("22px");
      expect(card.titleColor).toBe("rgb(255, 241, 223)");
      expect(card.titleToDesc).toBeCloseTo(12, 0);
      expect(card.descSize).toBe("15px");
      expect(card.descLine).toBe("24px");
      expect(card.descColor).toBe("rgba(255, 241, 223, 0.62)");
      expect(card.stroked).toBe(true);
    }

    // Under reduced motion the strokes simply show, fully drawn.
    const drawn = await section(page).evaluate((root) => {
      const stroke = root.querySelector<SVGGeometryElement>("[data-approach-icon] > *")!;
      return { dash: getComputedStyle(stroke).strokeDasharray, offset: getComputedStyle(stroke).strokeDashoffset };
    });
    expect(drawn.offset).toBe("0px");
    expect(drawn.dash).toBe("none");
  });
});

test.describe("our approach motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });

  test("cards rise in staggered while the icon strokes draw", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    // Pre-state: cards wait below their rise, icon strokes undrawn.
    // DrawSVG hides strokes via a zero dash followed by a huge gap.
    const before = await section(page).evaluate((root) => {
      const card = root.querySelector<HTMLElement>("[data-approach-card]")!;
      const stroke = root.querySelector<SVGGeometryElement>("[data-approach-icon] > *")!;
      return {
        opacity: getComputedStyle(card).opacity,
        transform: getComputedStyle(card).transform,
        drawn: parseFloat(getComputedStyle(stroke).strokeDasharray.split(",")[0]),
      };
    });
    expect(before.opacity).toBe("0");
    expect(before.transform).not.toBe("none");
    expect(before.drawn).toBeLessThan(1);

    await revealSection(page);

    const after = await section(page).evaluate((root) => {
      const card = root.querySelector<HTMLElement>("[data-approach-card]")!;
      const stroke = root.querySelector<SVGGeometryElement>("[data-approach-icon] > *")!;
      return {
        opacity: getComputedStyle(card).opacity,
        transform: getComputedStyle(card).transform,
        dash: getComputedStyle(stroke).strokeDasharray,
        drawn: parseFloat(getComputedStyle(stroke).strokeDasharray.split(",")[0]),
      };
    });
    expect(after.opacity).toBe("1");
    expect(after.transform).toBe("none");
    // The reveal completes and hands the strokes back to CSS.
    expect(after.dash).toBe("none");
  });

  test("spotlight hover: glow tracks the cursor, border goes gold, icon redraws", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const card = section(page).locator("[data-approach-card]").first();
    const box = (await card.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.3);
    await page.mouse.move(box.x + box.width * 0.27, box.y + box.height * 0.32);

    // The icon redraws once on entering: catch the strokes mid-draw.
    // DrawSVG expresses progress through the dasharray's first value.
    const strokeState = () =>
      card.evaluate((el) => {
        const stroke = el.querySelector<SVGGeometryElement>("[data-approach-icon] > *")!;
        return {
          dash: getComputedStyle(stroke).strokeDasharray,
          drawn: parseFloat(getComputedStyle(stroke).strokeDasharray.split(",")[0]),
          total: stroke.getTotalLength(),
        };
      });
    let caughtMidDraw = false;
    for (let i = 0; i < 12 && !caughtMidDraw; i += 1) {
      const state = await strokeState();
      if (state.dash !== "none" && state.drawn < state.total - 0.5) caughtMidDraw = true;
      await page.waitForTimeout(80);
    }
    expect(caughtMidDraw).toBe(true);

    // The CSS variables track the cursor inside the card...
    const spot = () =>
      card.evaluate((el) => ({
        x: el.style.getPropertyValue("--spot-x"),
        y: el.style.getPropertyValue("--spot-y"),
      }));
    const firstSpot = await spot();
    expect(firstSpot.x).toMatch(/px$/);
    const firstX = parseFloat(firstSpot.x);

    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.6);
    await expect.poll(async () => parseFloat((await spot()).x)).toBeGreaterThan(firstX + 40);

    // ...and the glow is showing while the border brightens to gold at 40%.
    await expect.poll(() => card.locator(".approach-card__glow").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    await expect
      .poll(() => card.evaluate((el) => getComputedStyle(el).borderTopColor))
      .toBe("rgba(181, 138, 79, 0.4)");
  });

  test("hovered cards lift 8px while neighbours recede", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const card = section(page).locator("[data-approach-card]").first();
    await card.hover();

    await expect
      .poll(() =>
        card.evaluate((el) => {
          const t = getComputedStyle(el).transform;
          return t === "none" ? 0 : new DOMMatrixReadOnly(t).m42;
        }),
      )
      .toBeCloseTo(-8, 0);

    await expect
      .poll(() =>
        section(page).evaluate((root) => {
          const cards = [...root.querySelectorAll<HTMLElement>("[data-approach-card]")];
          const t = getComputedStyle(cards[1]).transform;
          const scale = t === "none" ? 1 : new DOMMatrixReadOnly(t).a;
          return Math.abs(scale - 0.98) < 0.01 && Math.abs(Number(getComputedStyle(cards[1]).opacity) - 0.8) < 0.01;
        }),
      )
      .toBe(true);
  });

  test("the floor plan draws itself as the section scrolls through", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    const planDrawn = () =>
      section(page).evaluate((root) => {
        const stroke = root.querySelector<SVGGeometryElement>("[data-approach-plan] > g > *")!;
        return parseFloat(getComputedStyle(stroke).strokeDasharray.split(",")[0]) || 0;
      });

    const before = await planDrawn();
    await section(page).locator("[data-approach-cards]").scrollIntoViewIfNeeded();
    await expect.poll(planDrawn).toBeGreaterThan(before + 100);
    // The plan keeps drawing across the scroll range, never beyond its length.
    const drawn = await section(page).evaluate((root) => {
      const stroke = root.querySelector<SVGGeometryElement>("[data-approach-plan] > g > *")!;
      return {
        drawn: parseFloat(getComputedStyle(stroke).strokeDasharray.split(",")[0]) || 0,
        total: stroke.getTotalLength(),
      };
    });
    expect(drawn.drawn).toBeLessThanOrEqual(drawn.total + 1);
  });
});

test.describe("our approach on mobile", () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: "no-preference" });

  test("cards stack in one column with the reveal kept and the spotlight off", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const layout = await section(page).evaluate((root) => {
      const cards = [...root.querySelectorAll<HTMLElement>("[data-approach-card]")];
      return cards.map((card) => {
        const rect = card.getBoundingClientRect();
        return { left: rect.left, top: rect.top, width: rect.width };
      });
    });

    // Single column: shared left edge, stacked tops, full width.
    for (const card of layout) {
      expect(card.left).toBeCloseTo(layout[0].left, 0);
      expect(card.width).toBeCloseTo(layout[0].width, 0);
      expect(card.width).toBeGreaterThan(280);
    }
    for (let i = 1; i < layout.length; i += 1) {
      expect(layout[i].top).toBeGreaterThan(layout[i - 1].top);
    }

    // The stroke drawing runs, the spotlight does not.
    const card = section(page).locator("[data-approach-card]").first();
    const box = (await card.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.3);
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.4);
    const spot = await card.evaluate((el) => el.style.getPropertyValue("--spot-x"));
    expect(spot).toBe("");

    await expect(section(page).getByRole("heading", { level: 2, name: headline })).toBeVisible();
  });
});

test.describe("our approach without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps all copy and the line icons in place", async ({ page, request }) => {
    const response = await request.get("/");
    const text = visibleText(await response.text());
    expect(text).toContain(eyebrow);
    expect(text).toContain(headline);
    for (const card of cards) {
      expect(text).toContain(card.title);
      expect(text).toContain(card.description);
    }

    await page.goto("/");
    await expect(section(page).getByRole("heading", { level: 2, name: headline })).toBeVisible();
    await expect(section(page).locator("[data-approach-icon]")).toHaveCount(4);
    // Without JavaScript the strokes simply show, with no draw state at all.
    const dashStates = await section(page).evaluate((root) =>
      [...root.querySelectorAll<SVGGeometryElement>("[data-approach-icon] > *")].map(
        (el) => getComputedStyle(el).strokeDasharray,
      ),
    );
    for (const dash of dashStates) expect(dash).toBe("none");
  });
});

import { expect, test, type Page } from "@playwright/test";

const headline = "From the journal";
const sub = "Ideas, trends and behind-the-scenes insight.";
const cta = "Read the Journal";

const posts = [
  {
    title: "Five Ways to Bring Warmth into a Minimalist Space",
    category: "Inspiration",
  },
  {
    title: "How to Plan a Renovation Budget Without Surprises",
    category: "Guides",
  },
  {
    title: "Lighting 101: Layering Light for Every Room",
    category: "Guides",
  },
];
const studio = "Eden Interiors";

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

const section = (page: Page) => page.locator("[data-home-journal]");
const cards = (page: Page) => section(page).locator("[data-journal-card]");

/** Scroll the grid into view and wait out its entrance. */
async function revealSection(page: Page) {
  await section(page).locator("[data-journal-grid]").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      section(page).evaluate((root) => {
        const cards = [...root.querySelectorAll<HTMLElement>("[data-journal-card]")];
        const medias = [...root.querySelectorAll<HTMLElement>("[data-journal-media]")];
        if (cards.length === 0 || medias.length === 0) return false;
        return (
          cards.every((card) => getComputedStyle(card).opacity === "1") &&
          medias.every((media) => !getComputedStyle(media).clipPath.includes("100%"))
        );
      }),
    )
    .toBe(true);
}

test.describe("journal content and layout", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("renders the exact copy", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    await expect(
      section(page).getByRole("heading", { level: 2, name: headline }),
    ).toBeVisible();
    await expect(section(page).locator(".home-journal__sub")).toHaveText(sub);
    const button = section(page).getByRole("link", { name: cta });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("href", "/journal");

    for (const [index, post] of posts.entries()) {
      const card = cards(page).nth(index);
      await expect(card.locator(".journal-chip")).toHaveText(post.category);
      await expect(card.locator(".journal-card__name")).toHaveText(post.title);
      await expect(card.locator(".journal-card__by")).toHaveText(studio);
    }
  });

  test("a large lead card beside two stacked horizontal rows", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const layout = await section(page).evaluate((root) => {
      const rect = (selector: string, within?: Element) => {
        const el = (within ?? root).querySelector<HTMLElement>(selector)!;
        const box = el.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, width: box.width, height: box.height };
      };
      const grid = rect("[data-journal-grid]");
      const lead = rect("[data-journal-card]");
      const leadMedia = rect("[data-journal-media]", root.querySelector("[data-journal-card]")!);
      const stack = rect(".journal-stack");
      const stackEl = root.querySelector<HTMLElement>(".journal-stack")!;
      const rowCards = [...stackEl.querySelectorAll<HTMLElement>("[data-journal-card]")];
      const rows = rowCards.map((card) => {
        const media = card.querySelector<HTMLElement>("[data-journal-media]")!.getBoundingClientRect();
        const body = card.querySelector<HTMLElement>(".journal-card__body")!.getBoundingClientRect();
        const box = card.getBoundingClientRect();
        return {
          mediaShare: media.width / box.width,
          gapAfter: 0,
          mediaTop: media.top,
          bodyTop: body.top,
          top: box.top,
          bottom: box.bottom,
        };
      });
      return {
        columns: getComputedStyle(stackEl.parentElement!).gridTemplateColumns.split(" ").length,
        gridGap: getComputedStyle(stackEl.parentElement!).columnGap,
        stackGap: getComputedStyle(stackEl).gap,
        grid,
        lead,
        leadMediaRatio: leadMedia.width / leadMedia.height,
        stack,
        rows,
        rowGap: rows.length > 1 ? rows[1].top - rows[0].bottom : 0,
      };
    });

    // 12-column grid with 24px gaps; the lead spans 6, the stack 6.
    expect(layout.columns).toBe(12);
    expect(layout.gridGap).toBe("24px");
    expect(layout.stackGap).toBe("24px");
    expect(layout.rowGap).toBeCloseTo(24, 0);
    expect(layout.lead.width).toBeGreaterThan(layout.grid.width * 0.45);
    expect(layout.lead.width).toBeLessThan(layout.grid.width * 0.55);
    expect(layout.stack.left).toBeGreaterThan(layout.lead.right - 1);
    // The lead image is about 4:3; each row gives its image 40% of the card.
    expect(layout.leadMediaRatio).toBeCloseTo(4 / 3, 1);
    for (const row of layout.rows) {
      expect(row.mediaShare).toBeCloseTo(0.4, 1);
    }
  });

  test("chips, titles, author rows and arrows hold their type", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const type = await section(page).evaluate((root) => {
      const card = root.querySelector<HTMLElement>("[data-journal-card]")!;
      const chip = getComputedStyle(card.querySelector<HTMLElement>(".journal-chip")!);
      const title = getComputedStyle(card.querySelector<HTMLElement>(".journal-card__title")!);
      const body = getComputedStyle(card.querySelector<HTMLElement>(".journal-card__body")!);
      const surface = getComputedStyle(card);
      const avatar = getComputedStyle(card.querySelector<HTMLElement>(".journal-card__avatar")!);
      const by = getComputedStyle(card.querySelector<HTMLElement>(".journal-card__by")!);
      const arrow = getComputedStyle(card.querySelector<HTMLElement>(".journal-card__arrow")!);
      return {
        chip: {
          size: chip.fontSize,
          transform: chip.textTransform,
          color: chip.color,
          radius: chip.borderRadius,
          border: chip.borderTopWidth,
        },
        title: { size: title.fontSize, family: title.fontFamily },
        padding: body.padding,
        surface: {
          background: surface.backgroundColor,
          radius: surface.borderRadius,
          border: surface.borderTopWidth,
        },
        avatar: { width: avatar.width, height: avatar.height, radius: avatar.borderRadius },
        by: { size: by.fontSize, color: by.color },
        arrow: { width: arrow.width, height: arrow.height, radius: arrow.borderRadius },
      };
    });

    // 13px uppercase gold chip with a hairline border and 4px radius.
    expect(type.chip).toEqual({
      size: "13px",
      transform: "uppercase",
      color: "rgb(181, 138, 79)",
      radius: "4px",
      border: "1px",
    });
    // 22px Urbanist titles over 24px card padding and a white-cream surface.
    expect(type.title.size).toBe("22px");
    expect(type.title.family).toMatch(/urbanist|system-ui/i);
    expect(type.padding).toBe("24px");
    expect(type.surface.background).toBe("rgba(255, 255, 255, 0.5)");
    expect(type.surface.radius).toBe("6px");
    expect(type.surface.border).toBe("1px");
    // Small avatar with the studio name, and a 44px circle arrow.
    expect(type.avatar).toEqual({ width: "32px", height: "32px", radius: "50%" });
    expect(type.by.size).toBe("14px");
    expect(type.arrow).toEqual({ width: "44px", height: "44px", radius: "50%" });
  });
});

test.describe("journal motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });

  test("cards rise in staggered while their images clip open", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    const before = await section(page).evaluate((root) => {
      const card = root.querySelector<HTMLElement>("[data-journal-card]")!;
      const media = root.querySelector<HTMLElement>("[data-journal-media]")!;
      return {
        opacity: getComputedStyle(card).opacity,
        transform: getComputedStyle(card).transform,
        clip: getComputedStyle(media).clipPath,
      };
    });
    expect(before.opacity).toBe("0");
    expect(before.transform).not.toBe("none");
    expect(before.clip).toContain("100%");

    await revealSection(page);

    const after = await section(page).evaluate((root) => {
      const card = root.querySelector<HTMLElement>("[data-journal-card]")!;
      const media = root.querySelector<HTMLElement>("[data-journal-media]")!;
      return {
        opacity: getComputedStyle(card).opacity,
        transform: getComputedStyle(card).transform,
        clip: getComputedStyle(media).clipPath,
      };
    });
    expect(after.opacity).toBe("1");
    expect(after.transform).toBe("none");
    expect(after.clip).not.toContain("100%");
  });

  test("hover lifts the card, zooms the image, draws the underline and fills the arrow", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);
    await page.waitForTimeout(200);

    const card = cards(page).first();
    await card.hover({ position: { x: 120, y: 120 } });

    const state = () =>
      card.evaluate((el) => {
        const zoom = el.querySelector<HTMLElement>(".journal-card__zoom")!;
        const name = el.querySelector<HTMLElement>(".journal-card__name")!;
        const arrow = el.querySelector<HTMLElement>(".journal-card__arrow")!;
        const svg = arrow.querySelector<SVGElement>("svg")!;
        const matrix = (value: string) =>
          !value || value === "none" ? { a: 1, b: 0, f: 0 } : new DOMMatrixReadOnly(value);
        const cardM = matrix(getComputedStyle(el).transform);
        const zoomM = matrix(getComputedStyle(zoom).transform);
        const underlineM = matrix(getComputedStyle(name, "::after").transform);
        const arrowM = matrix(getComputedStyle(svg).transform);
        return {
          lift: cardM.f,
          zoom: zoomM.a,
          underline: underlineM.a,
          arrowFill: getComputedStyle(arrow).backgroundColor,
          arrowTurn: arrowM.b,
        };
      });

    await expect
      .poll(async () => (await state()).lift)
      .toBeCloseTo(-6, 1);
    await page.waitForTimeout(300);
    const settled = await state();
    expect(settled.zoom).toBeGreaterThan(1.05);
    expect(settled.zoom).toBeLessThan(1.07);
    expect(settled.underline).toBeGreaterThan(0.97);
    expect(settled.arrowFill).toBe("rgb(181, 138, 79)");
    expect(Math.abs(settled.arrowTurn)).toBeGreaterThan(0.6);
  });

  test("the gold Read disc trails the cursor over the cards", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    // Park the viewport so a point above the grid is outside it.
    await page.evaluate(() => {
      const el = document.querySelector("[data-journal-grid]");
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 250);
    });

    const badge = section(page).locator("[data-journal-read]");
    const box = (await cards(page).first().boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect
      .poll(async () => Number(await badge.evaluate((el) => getComputedStyle(el).opacity)))
      .toBeGreaterThan(0.9);

    // The disc rides the cursor (fixed at clientX/Y - 44).
    const cursor = await page.evaluate(() => ({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    }));
    await page.mouse.move(cursor.x, cursor.y, { steps: 4 });
    await page.waitForTimeout(450);
    const disc = await badge.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
    expect(Math.abs(disc.x - cursor.x)).toBeLessThan(24);
    expect(Math.abs(disc.y - cursor.y)).toBeLessThan(24);

    // Leaving the grid tucks it away again.
    await page.mouse.move(60, 40);
    await expect
      .poll(async () => Number(await badge.evaluate((el) => getComputedStyle(el).opacity)))
      .toBeLessThan(0.1);
  });

  test("the images parallax inside their frames", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const imgTransform = () =>
      section(page).evaluate((root) => {
        const img = root.querySelector<HTMLElement>("[data-journal-img]")!;
        return getComputedStyle(img).transform;
      });

    const before = await imgTransform();
    await page.evaluate(() => window.scrollBy(0, 420));
    await expect.poll(imgTransform).not.toBe(before);
  });
});

test.describe("journal on mobile", () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: "no-preference" });

  test("cards stack in one column and the rows go vertical", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const layout = await section(page).evaluate((root) => {
      const cards = [...root.querySelectorAll<HTMLElement>("[data-journal-card]")];
      return cards.map((card) => {
        const box = card.getBoundingClientRect();
        const media = card.querySelector<HTMLElement>("[data-journal-media]")!.getBoundingClientRect();
        const body = card.querySelector<HTMLElement>(".journal-card__body")!.getBoundingClientRect();
        return {
          left: box.left,
          width: box.width,
          mediaShare: media.width / box.width,
          vertical: media.bottom <= body.top + 2,
        };
      });
    });

    expect(layout).toHaveLength(3);
    // Single column: one shared left edge and near-identical widths.
    for (const card of layout) {
      expect(card.left).toBeCloseTo(layout[0].left, 0);
      expect(card.width).toBeCloseTo(layout[0].width, 0);
      // Every card shows its image full-width on top...
      expect(card.mediaShare).toBeGreaterThan(0.9);
      // ...with the text stacked underneath.
      expect(card.vertical).toBe(true);
    }
  });
});

test.describe("journal without JavaScript", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "reduce" });

  test("keeps the copy, the cards and the button in place", async ({ page }) => {
    await page.goto("/");
    await expect(
      section(page).getByRole("heading", { level: 2, name: headline }),
    ).toBeVisible();
    await expect(section(page).locator(".home-journal__sub")).toHaveText(sub);
    await expect(section(page).getByRole("link", { name: cta })).toBeVisible();
    await expect(cards(page)).toHaveCount(3);
    await expect(cards(page).first().locator(".journal-card__name")).toHaveText(posts[0].title);
    await expect(cards(page).first().locator(".journal-card__arrow")).toBeVisible();
  });
});

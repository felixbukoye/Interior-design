import { expect, test, type Page } from "@playwright/test";

const headline = "Selected work";
const sub = "Spaces we are proud to have shaped.";
const viewAll = "View All Projects";

const cards = [
  {
    name: "Westmount Courtyard House",
    meta: "Residential, Montreal",
    description: "A warm, minimal family home built around natural light and texture.",
  },
  {
    name: "Mile End Kitchen",
    meta: "Hospitality, Montreal",
    description: "A contemporary café where stone, timber and soft lighting set the mood.",
  },
  {
    name: "Saint-Laurent Studio",
    meta: "Commercial, Montreal",
    description: "A workspace designed for focus, collaboration and brand presence.",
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

const section = (page: Page) => page.locator("[data-home-projects]");

/** Scroll the cards into view and wait out their entrance. */
async function revealSection(page: Page) {
  await section(page).locator("[data-projects-track]").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      section(page).evaluate((root) => {
        const card = root.querySelector<HTMLElement>("[data-project-card]");
        const media = root.querySelector<HTMLElement>("[data-project-media]");
        if (!card || !media) return false;
        return (
          getComputedStyle(card).opacity === "1" && !getComputedStyle(media).clipPath.includes("100%")
        );
      }),
    )
    .toBe(true);
}

/** Server text with comment seams and tags removed, apostrophes normalised. */
function visibleText(html: string): string {
  return html.replace(/<!--.*?-->/g, "").replace(/<[^>]*>/g, "").replace(/&#x27;/g, "'");
}

test.describe("featured projects content and layout", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("renders the exact copy and every destination", async ({ page, request }) => {
    const response = await request.get("/");
    const text = visibleText(await response.text());
    for (const copy of [headline, sub, viewAll]) {
      expect(text).toContain(copy);
    }
    for (const card of cards) {
      expect(text).toContain(card.name);
      expect(text).toContain(card.meta);
      expect(text).toContain(card.description);
    }

    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);
    const projects = section(page);
    await expect(projects.getByRole("heading", { level: 2, name: headline })).toBeVisible();
    await expect(projects.getByText(sub)).toBeVisible();

    const button = projects.getByRole("link", { name: viewAll });
    await expect(button).toHaveAttribute("href", "/projects");

    const names = projects.locator("[data-project-name]");
    await expect(names).toHaveCount(3);
    for (const [i, card] of cards.entries()) {
      await expect(names.nth(i)).toContainText(card.name);
      await expect(names.nth(i)).toHaveAttribute("href", "/projects");
      await expect(projects.locator("[data-project-meta]").nth(i)).toHaveText(card.meta);
      await expect(projects.locator("[data-project-desc]").nth(i)).toHaveText(card.description);
    }
  });

  test("header row on cream: ink headline, muted subheadline and a gold button", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const head = root.querySelector<HTMLElement>(".home-projects__head")!;
      const title = root.querySelector<HTMLElement>("[data-projects-title]")!;
      const subEl = root.querySelector<HTMLElement>("[data-projects-sub]")!;
      const button = root.querySelector<HTMLElement>("a.home-projects__all")!;
      const track = root.querySelector<HTMLElement>("[data-projects-track]")!;
      return {
        background: getComputedStyle(root).backgroundColor,
        padding: getComputedStyle(root).paddingTop,
        alignItems: getComputedStyle(head).alignItems,
        titleColor: getComputedStyle(title).color,
        subColor: getComputedStyle(subEl).color,
        buttonBg: getComputedStyle(button).backgroundColor,
        buttonRightGap: head.getBoundingClientRect().right - button.getBoundingClientRect().right,
        headToCards: track.getBoundingClientRect().top - head.getBoundingClientRect().bottom,
      };
    });

    expect(metrics.background).toBe("rgb(255, 241, 223)");
    expect(metrics.padding).toBe("120px");
    expect(metrics.alignItems).toBe("baseline");
    expect(metrics.titleColor).toBe("rgb(23, 21, 19)");
    expect(metrics.subColor).toBe("rgb(107, 97, 87)");
    expect(metrics.buttonBg).toBe("rgb(181, 138, 79)");
    expect(metrics.buttonRightGap).toBeCloseTo(0, 0);
    expect(metrics.headToCards).toBeCloseTo(56, 0);
  });

  test("three 2:3 portrait cards fill the container with gold caption lines", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const layout = await section(page).evaluate((root) => {
      const track = root.querySelector<HTMLElement>("[data-projects-track]")!;
      const controls = root.querySelector<HTMLElement>("[data-projects-controls]")!;
      const cards = [...root.querySelectorAll<HTMLElement>("[data-project-card]")];
      return {
        gap: getComputedStyle(track).gap,
        controlsDisplay: getComputedStyle(controls).display,
        trackWidth: track.getBoundingClientRect().width,
        cards: cards.map((card) => {
          const media = card.querySelector<HTMLElement>("[data-project-media]")!;
          const name = card.querySelector<HTMLElement>("[data-project-name]")!;
          const meta = card.querySelector<HTMLElement>("[data-project-meta]")!;
          const desc = card.querySelector<HTMLElement>("[data-project-desc]")!;
          const rect = media.getBoundingClientRect();
          return {
            width: rect.width,
            ratio: rect.height / rect.width,
            radius: getComputedStyle(media).borderRadius,
            nameSize: getComputedStyle(name.querySelector<HTMLElement>(".prj-card__name")!).fontSize,
            metaSize: getComputedStyle(meta).fontSize,
            metaColor: getComputedStyle(meta).color,
            descSize: getComputedStyle(desc).fontSize,
            descLine: getComputedStyle(desc).lineHeight,
            descColor: getComputedStyle(desc).color,
            gapNameMeta: meta.getBoundingClientRect().top - name.getBoundingClientRect().bottom,
            gapMetaDesc: desc.getBoundingClientRect().top - meta.getBoundingClientRect().bottom,
          };
        }),
      };
    });

    expect(layout.gap).toBe("24px");
    expect(layout.controlsDisplay).toBe("none");

    // The row fills the shell without overflowing it.
    const sum = layout.cards.reduce((acc, card) => acc + card.width, 0) + 48;
    expect(sum).toBeCloseTo(layout.trackWidth, 0);
    expect(layout.trackWidth).toBeGreaterThan(1100);
    expect(layout.trackWidth).toBeLessThanOrEqual(1240);

    for (const card of layout.cards) {
      expect(card.ratio).toBeGreaterThan(1.44);
      expect(card.ratio).toBeLessThan(1.56);
      expect(card.radius).toBe("6px");
      expect(card.nameSize).toBe("22px");
      expect(card.metaSize).toBe("14px");
      expect(card.metaColor).toBe("rgb(181, 138, 79)");
      expect(card.descSize).toBe("15px");
      expect(card.descLine).toBe("24px");
      expect(card.descColor).toBe("rgb(107, 97, 87)");
      expect(card.gapNameMeta).toBeCloseTo(16, 0);
      expect(card.gapMetaDesc).toBeCloseTo(16, 0);
    }
  });
});

test.describe("featured projects motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });

  test("cards rise into place while their photographs clip open", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    // Pre-state: cards wait below their rise, images behind their clip.
    const before = await section(page).evaluate((root) => {
      const card = root.querySelector<HTMLElement>("[data-project-card]")!;
      const media = root.querySelector<HTMLElement>("[data-project-media]")!;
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
      const card = root.querySelector<HTMLElement>("[data-project-card]")!;
      const media = root.querySelector<HTMLElement>("[data-project-media]")!;
      return {
        opacity: getComputedStyle(card).opacity,
        transform: getComputedStyle(card).transform,
        clip: getComputedStyle(media).clipPath,
      };
    });
    // The reveal completes and hands the transforms back to CSS.
    expect(after.opacity).toBe("1");
    expect(after.transform).toBe("none");
    expect(after.clip).not.toContain("100%");
  });

  test("hovering a card zooms the photo, draws the gold underline and dims the rest", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const card = section(page).locator("[data-project-card]").first();
    await card.hover();

    // Wait for the hover transitions to settle.
    await expect
      .poll(() =>
        card.evaluate((el) => {
          const t = getComputedStyle(el.querySelector<HTMLElement>("[data-project-zoom]")!).transform;
          return t === "none" ? 1 : new DOMMatrixReadOnly(t).a;
        }),
      )
      .toBeCloseTo(1.06, 2);

    await expect
      .poll(() =>
        card.evaluate((el) => {
          const t = getComputedStyle(el.querySelector<HTMLElement>(".prj-card__name")!, "::after").transform;
          return t === "none" ? 0 : new DOMMatrixReadOnly(t).a;
        }),
      )
      .toBeCloseTo(1, 2);

    // The neighbouring cards step back to 0.6.
    await expect
      .poll(() =>
        section(page).evaluate((root) => {
          const cards = [...root.querySelectorAll<HTMLElement>("[data-project-card]")];
          return Math.max(
            Number(getComputedStyle(cards[1]).opacity),
            Number(getComputedStyle(cards[2]).opacity),
          );
        }),
      )
      .toBeCloseTo(0.6, 2);

    // The "View" badge appears and trails the cursor.
    const badge = section(page).locator("[data-projects-view]");
    await expect.poll(() => badge.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");

    const first = (await badge.boundingBox())!;
    const box = (await card.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.82, box.y + box.height * 0.35);
    await expect
      .poll(async () => {
        const moved = await badge.boundingBox();
        return moved ? Math.abs(moved.x - first.x) + Math.abs(moved.y - first.y) : 0;
      })
      .toBeGreaterThan(40);
  });

  test("photographs parallax inside their masks as the page scrolls", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const ty = () =>
      section(page).evaluate((root) =>
        [...root.querySelectorAll<HTMLElement>("[data-project-zoom] img")].map((img) => {
          const t = getComputedStyle(img).transform;
          return t === "none" ? 0 : new DOMMatrixReadOnly(t).m42;
        }),
      );

    const atTop = await ty();
    await page.evaluate(() => window.scrollBy(0, 480));
    await expect.poll(async () => (await ty())[0]).not.toBe(atTop[0]);
    const atMid = await ty();

    await page.evaluate(() => window.scrollBy(0, 720));
    await expect.poll(async () => (await ty())[0]).not.toBe(atMid[0]);
    const atEnd = await ty();

    // The translation stays inside the yPercent -8..8 envelope.
    const heights = await section(page).evaluate((root) =>
      [...root.querySelectorAll<HTMLElement>("[data-project-zoom] img")].map(
        (img) => img.getBoundingClientRect().height,
      ),
    );
    for (const readings of [atTop, atMid, atEnd]) {
      readings.forEach((value, i) => {
        expect(Math.abs(value)).toBeLessThanOrEqual(heights[i] * 0.08 + 2);
      });
    }
  });

  test("clicking a card flips its photo to full screen before routing", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const link = section(page).locator("[data-project-name]").nth(1);
    await link.click();

    // The flip overlay expands the photograph across the viewport...
    const overlay = page.locator("body > .prj-flip");
    await expect(overlay).toBeAttached();
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const img = document.querySelector<HTMLElement>("body > .prj-flip img");
            return img ? img.getBoundingClientRect().width : 0;
          }),
        { timeout: 550 },
      )
      .toBeGreaterThan(500);

    // ...and then the page routes to the projects archive.
    await page.waitForURL("**/projects");
    await expect(overlay).toBeHidden();
  });
});

test.describe("featured projects slider below 1024px", () => {
  test.use({ viewport: { width: 900, height: 800 }, reducedMotion: "no-preference" });

  test("arrows and the progress counter move the row one card at a time", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const controls = section(page).locator("[data-projects-controls]");
    const counter = section(page).locator("[data-projects-counter]");
    await expect(controls).toBeVisible();

    const sizes = await controls.evaluate((el) => {
      const p = el.querySelector("[data-projects-prev]")!.getBoundingClientRect();
      const n = el.querySelector("[data-projects-next]")!.getBoundingClientRect();
      return { w: p.width, h: p.height, gap: n.left - p.right };
    });
    expect([sizes.w, sizes.h]).toEqual([48, 48]);
    expect(sizes.gap).toBeCloseTo(12, 0);
    await expect(counter).toHaveText("1/3");

    const trackX = () =>
      section(page).evaluate((root) => {
        const track = root.querySelector<HTMLElement>("[data-projects-track]")!;
        const t = getComputedStyle(track).transform;
        return t === "none" ? 0 : new DOMMatrixReadOnly(t).m41;
      });
    const snapAt = (index: number) =>
      section(page).evaluate((root, i) => {
        const track = root.querySelector<HTMLElement>("[data-projects-track]")!;
        const cards = [...root.querySelectorAll<HTMLElement>("[data-project-card]")];
        const minX = Math.min(0, track.clientWidth - track.scrollWidth);
        return Math.max(minX, -cards[i].offsetLeft);
      }, index);

    await section(page).locator("[data-projects-next]").click();
    await expect(counter).toHaveText("2/3");
    await expect.poll(async () => Math.abs((await trackX()) - (await snapAt(1)))).toBeLessThan(2);

    await section(page).locator("[data-projects-next]").click();
    await expect(counter).toHaveText("3/3");
    await expect.poll(async () => Math.abs((await trackX()) - (await snapAt(2)))).toBeLessThan(2);

    // Clamped at the last card.
    await section(page).locator("[data-projects-next]").click();
    await expect(counter).toHaveText("3/3");

    await section(page).locator("[data-projects-prev]").click();
    await expect(counter).toHaveText("2/3");
    await expect.poll(async () => Math.abs((await trackX()) - (await snapAt(1)))).toBeLessThan(2);

    await section(page).locator("[data-projects-prev]").click();
    await expect(counter).toHaveText("1/3");
    await section(page).locator("[data-projects-prev]").click();
    await expect(counter).toHaveText("1/3");
  });

  test("the row drags onto a snap point while the dragged card scales down", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const track = section(page).locator("[data-projects-track]");
    const box = (await track.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5 - 520, box.y + box.height * 0.5, { steps: 12 });

    // While dragging, the dragged card eases to 0.97.
    await expect
      .poll(() =>
        section(page).evaluate((root) => {
          const card = root.querySelector<HTMLElement>("[data-project-card]")!;
          const t = getComputedStyle(card).transform;
          return t === "none" ? 1 : new DOMMatrixReadOnly(t).a;
        }),
      )
      .toBeCloseTo(0.97, 2);

    await page.mouse.up();

    // The row settles onto a snap point and the counter follows it.
    await expect
      .poll(() =>
        section(page).evaluate((root) => {
          const trackEl = root.querySelector<HTMLElement>("[data-projects-track]")!;
          const cards = [...root.querySelectorAll<HTMLElement>("[data-project-card]")];
          const minX = Math.min(0, trackEl.clientWidth - trackEl.scrollWidth);
          const snaps = cards.map((c) => Math.max(minX, -c.offsetLeft));
          const t = getComputedStyle(trackEl).transform;
          const x = t === "none" ? 0 : new DOMMatrixReadOnly(t).m41;
          const nearest = snaps.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), snaps[0]);
          return {
            settled: Math.abs(nearest - x) < 2 && Math.abs(x) > 30,
            counter: `${snaps.indexOf(nearest) + 1}/3`,
          };
        }),
      )
      .toEqual({ settled: true, counter: expect.stringMatching(/\/3$/) });

    const state = await section(page).evaluate((root) => {
      const trackEl = root.querySelector<HTMLElement>("[data-projects-track]")!;
      const cards = [...root.querySelectorAll<HTMLElement>("[data-project-card]")];
      const minX = Math.min(0, trackEl.clientWidth - trackEl.scrollWidth);
      const snaps = cards.map((c) => Math.max(minX, -c.offsetLeft));
      const t = getComputedStyle(trackEl).transform;
      const x = t === "none" ? 0 : new DOMMatrixReadOnly(t).m41;
      const nearest = snaps.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), snaps[0]);
      return snaps.indexOf(nearest);
    });
    await expect(section(page).locator("[data-projects-counter]")).toHaveText(`${state + 1}/3`);

    // The dragged card relaxes back to 1.
    await expect
      .poll(() =>
        section(page).evaluate((root) => {
          const card = root.querySelector<HTMLElement>("[data-project-card]")!;
          const t = getComputedStyle(card).transform;
          return t === "none" ? 1 : new DOMMatrixReadOnly(t).a;
        }),
      )
      .toBeCloseTo(1, 2);
  });
});

test.describe("featured projects on mobile", () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: "no-preference" });

  test("stays usable with the view badge kept away", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    // No cursor badge on small screens.
    await expect(section(page).locator("[data-projects-view]")).toBeHidden();

    await expect(section(page).locator("[data-projects-title]")).toBeVisible();
    await expect(section(page).locator("[data-project-name]").first()).toBeVisible();
    await expect(section(page).locator("[data-projects-counter]")).toHaveText("1/3");

    // The row still drags.
    const track = section(page).locator("[data-projects-track]");
    const box = (await track.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6 - 220, box.y + box.height * 0.4, { steps: 12 });
    await page.mouse.up();
    await expect
      .poll(() =>
        section(page).evaluate((root) => {
          const trackEl = root.querySelector<HTMLElement>("[data-projects-track]")!;
          const t = getComputedStyle(trackEl).transform;
          return t === "none" ? 0 : Math.abs(new DOMMatrixReadOnly(t).m41);
        }),
      )
      .toBeGreaterThan(30);
  });
});

test.describe("featured projects without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps all copy, photography and links in place", async ({ page, request }) => {
    const response = await request.get("/");
    const text = visibleText(await response.text());
    for (const copy of [headline, sub, viewAll]) {
      expect(text).toContain(copy);
    }
    for (const card of cards) {
      expect(text).toContain(card.name);
      expect(text).toContain(card.meta);
      expect(text).toContain(card.description);
    }

    await page.goto("/");
    await expect(section(page).getByRole("heading", { level: 2, name: headline })).toBeVisible();
    for (const card of cards) {
      await expect(section(page).getByText(card.description)).toBeVisible();
      const link = section(page).locator("[data-project-name]", { hasText: card.name });
      await expect(link).toHaveAttribute("href", "/projects");
    }
    await expect(section(page).locator("[data-project-media] img")).toHaveCount(3);
  });
});

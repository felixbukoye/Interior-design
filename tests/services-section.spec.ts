import { expect, test, type Page } from "@playwright/test";

const headline = "What we do";
const sub = "Four disciplines. One standard of excellence.";
const allServices = "All Services";

const disciplines = [
  {
    name: "Residential",
    description:
      "Homes designed around your life, from a single room to a complete transformation.",
    href: "/services/full-home-design",
    count: 4,
  },
  {
    name: "Commercial",
    description:
      "Workspaces and showrooms that strengthen your brand and support your people.",
    href: "/services/office-and-workspace-design",
    count: 2,
  },
  {
    name: "Hospitality",
    description:
      "Restaurants, cafés and hotels designed to create atmosphere and drive return visits.",
    href: "/services/restaurants-and-cafes",
    count: 2,
  },
  {
    name: "Specialist",
    description:
      "Bespoke furniture, lighting, art and turnkey delivery to complete the vision.",
    href: "/services/bespoke-furniture-and-joinery",
    count: 4,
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

const section = (page: Page) => page.locator("[data-home-services]");

/** Scroll the cards into view and wait out their entrance. */
async function revealSection(page: Page) {
  await section(page).locator("[data-services-cards]").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      section(page).evaluate((root) => {
        const card = root.querySelector<HTMLElement>("[data-services-card]");
        if (!card) return false;
        const clip = getComputedStyle(card).clipPath;
        return getComputedStyle(card).opacity === "1" && !clip.includes("100%");
      }),
    )
    .toBe(true);
}

/** Server text with comment seams and tags removed, apostrophes normalised. */
function visibleText(html: string): string {
  return html.replace(/<!--.*?-->/g, "").replace(/<[^>]*>/g, "").replace(/&#x27;/g, "'");
}

test.describe("services overview content and layout", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("renders the exact copy and every destination", async ({ page, request }) => {
    const response = await request.get("/");
    const text = visibleText(await response.text());
    for (const copy of [headline, sub, allServices]) {
      expect(text).toContain(copy);
    }
    for (const discipline of disciplines) {
      expect(text).toContain(discipline.description);
      expect(text).toContain(`Explore ${discipline.name}`);
    }

    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);
    const services = section(page);
    await expect(services.getByRole("heading", { level: 2, name: headline })).toBeVisible();
    await expect(services.getByText(sub)).toBeVisible();

    const button = services.getByRole("link", { name: allServices });
    await expect(button).toHaveAttribute("href", "/services");

    for (const discipline of disciplines) {
      await expect(services.getByText(discipline.name, { exact: true }).first()).toBeVisible();
      const explore = services.getByRole("link", { name: `Explore ${discipline.name}` });
      await expect(explore).toHaveAttribute("href", discipline.href);
    }

    // The index words lead to each category's first subpage.
    const words = services.locator("[data-services-word]");
    await expect(words).toHaveCount(4);
    for (const [i, discipline] of disciplines.entries()) {
      await expect(words.nth(i)).toHaveAttribute("href", discipline.href);
      await expect(words.nth(i)).toContainText(discipline.name);
    }
  });

  test("header row: espresso gradient, light title, muted subheadline and a gold button on the baseline", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const head = root.querySelector<HTMLElement>(".home-services__head")!;
      const title = root.querySelector<HTMLElement>("[data-services-title]")!;
      const subEl = root.querySelector<HTMLElement>("[data-services-sub]")!;
      const button = root.querySelector<HTMLElement>("a.home-services__all")!;
      const cards = root.querySelector<HTMLElement>("[data-services-cards]")!;
      return {
        background: getComputedStyle(root).backgroundImage,
        alignItems: getComputedStyle(head).alignItems,
        titleColor: getComputedStyle(title).color,
        subColor: getComputedStyle(subEl).color,
        buttonBg: getComputedStyle(button).backgroundColor,
        buttonRightGap: head.getBoundingClientRect().right - button.getBoundingClientRect().right,
        headToCards: cards.getBoundingClientRect().top - head.getBoundingClientRect().bottom,
        headToCardsMargin: getComputedStyle(head).marginBottom,
      };
    });

    // Subtle vertical espresso gradient behind the whole section.
    expect(metrics.background).toContain("linear-gradient");
    // Headline row: title and button share a baseline.
    expect(metrics.alignItems).toBe("baseline");
    expect(metrics.titleColor).toBe("rgb(255, 241, 223)");
    expect(metrics.subColor).toBe("rgba(255, 241, 223, 0.62)");
    expect(metrics.buttonBg).toBe("rgb(181, 138, 79)");
    // The button hugs the right edge of the container.
    expect(metrics.buttonRightGap).toBeLessThan(5);
    // 56px from the header row down to the cards.
    expect(metrics.headToCardsMargin).toBe("56px");
    expect(metrics.headToCards).toBeCloseTo(56, 0);
  });

  test("four portrait cards with cream label bars and gold circle arrows", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const cards = [...root.querySelectorAll<HTMLElement>("[data-services-card]")];
      const rects = cards.map((card) => card.getBoundingClientRect());
      const gaps = rects.slice(1).map((rect, i) => rect.left - rects[i].right);
      const first = cards[0];
      const firstRect = first.getBoundingClientRect();
      const media = first.querySelector<HTMLElement>("[data-services-media]")!;
      const mediaRect = media.getBoundingClientRect();
      const label = first.querySelector<HTMLElement>("[data-services-label]")!;
      const arrow = first.querySelector<HTMLElement>("[data-services-arrow]")!;
      const name = first.querySelector<HTMLElement>(".svc-card__name")!;
      return {
        count: cards.length,
        widths: rects.map((rect) => rect.width),
        ratios: rects.map((rect) => rect.height / rect.width),
        gaps,
        radius: getComputedStyle(first).borderRadius,
        mediaCover:
          Math.abs(mediaRect.width - firstRect.width) < 1 &&
          Math.abs(mediaRect.height - firstRect.height) < 1,
        labelHeight: label.getBoundingClientRect().height,
        labelBg: getComputedStyle(label).backgroundColor,
        labelBottomGap: firstRect.bottom - label.getBoundingClientRect().bottom,
        nameColor: getComputedStyle(name).color,
        arrowSize: [arrow.getBoundingClientRect().width, arrow.getBoundingClientRect().height],
        arrowBg: getComputedStyle(arrow).backgroundColor,
        arrowSvg: arrow.querySelectorAll("svg").length,
      };
    });

    expect(metrics.count).toBe(4);
    for (const gap of metrics.gaps) expect(gap).toBeCloseTo(24, 0);
    for (const width of metrics.widths) expect(width).toBeCloseTo(metrics.widths[0], 0);
    // "About 3:4" portrait.
    for (const ratio of metrics.ratios) expect(ratio).toBeCloseTo(4 / 3, 1);
    expect(metrics.radius).toBe("6px");
    expect(metrics.mediaCover).toBe(true);
    // Cream 64px label bar pinned to the bottom of the card.
    expect(metrics.labelHeight).toBe(64);
    expect(metrics.labelBg).toBe("rgb(255, 241, 223)");
    expect(metrics.labelBottomGap).toBeCloseTo(0, 0);
    expect(metrics.nameColor).toBe("rgb(23, 21, 19)");
    // 44px gold circle arrow with a single stroke arrow.
    expect(metrics.arrowSize).toEqual([44, 44]);
    expect(metrics.arrowBg).toBe("rgb(181, 138, 79)");
    expect(metrics.arrowSvg).toBe(1);
  });

  test("discipline index: giant words with superscript counts", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const metrics = await section(page).evaluate((root) => {
      const index = root.querySelector<HTMLElement>("[data-services-index]")!;
      const words = [...index.querySelectorAll<HTMLElement>("[data-services-word]")];
      return {
        indexGapTop:
          index.getBoundingClientRect().top -
          (index.previousElementSibling as HTMLElement).getBoundingClientRect().bottom,
        words: words.map((word) => {
          const count = word.querySelector<HTMLElement>("[data-services-count]")!;
          const wordRect = word.getBoundingClientRect();
          const countRect = count.getBoundingClientRect();
          return {
            text: word.textContent?.trim().replace(/\s+/g, " "),
            fontSize: parseFloat(getComputedStyle(word).fontSize),
            weight: getComputedStyle(word).fontWeight,
            color: getComputedStyle(word).color,
            countSize: parseFloat(getComputedStyle(count).fontSize),
            // The count rides in the upper half of the giant word.
            countRise: countRect.top - wordRect.top < wordRect.height / 2,
          };
        }),
      };
    });

    // 96px between the cards and the index.
    expect(metrics.indexGapTop).toBeCloseTo(96, 0);
    expect(metrics.words).toHaveLength(4);
    for (const [i, word] of metrics.words.entries()) {
      expect(word.text).toBe(`${disciplines[i].name}${disciplines[i].count}`);
      // Oversized: clamp(56px, 8vw, 112px) → 112px at 1440.
      expect(word.fontSize).toBeGreaterThanOrEqual(56);
      expect(word.fontSize).toBeLessThanOrEqual(112);
      expect(word.weight).toBe("300");
      expect(word.color).toBe("rgba(255, 241, 223, 0.25)");
      // A small superscript count rides above the word.
      expect(word.countSize).toBeLessThan(word.fontSize / 3);
      expect(word.countRise).toBe(true);
    }
  });
});

test.describe("services overview motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });

  test("cards reveal from the bottom while images settle from 1.25", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    // Pre-state: cards wait behind their clip, images hold their over-scale.
    const before = await section(page).evaluate((root) => {
      const card = root.querySelector<HTMLElement>("[data-services-card]")!;
      const img = root.querySelector<HTMLElement>("[data-services-media] img")!;
      const t = getComputedStyle(img).transform;
      return {
        clip: getComputedStyle(card).clipPath,
        imgScale: t === "none" ? 1 : new DOMMatrixReadOnly(t).a,
      };
    });
    expect(before.clip).toContain("100%");
    expect(before.imgScale).toBeCloseTo(1.25, 2);

    await revealSection(page);

    const after = await section(page).evaluate((root) => {
      const img = root.querySelector<HTMLElement>("[data-services-media] img")!;
      const t = getComputedStyle(img).transform;
      return t === "none" ? 1 : new DOMMatrixReadOnly(t).a;
    });
    // The reveal completes and hands the transforms back to CSS.
    expect(after).toBeCloseTo(1, 2);
  });

  test("hovering a card zooms the image and slides up the description", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const card = section(page).locator("[data-services-card]").first();
    await card.hover();

    // Wait for the hover transitions to settle on the zoomed state.
    await expect
      .poll(() =>
        card.evaluate((el) => {
          const t = getComputedStyle(el.querySelector<HTMLElement>("[data-services-media] img")!).transform;
          return t === "none" ? 1 : new DOMMatrixReadOnly(t).a;
        }),
      )
      .toBeCloseTo(1.08, 2);

    const metrics = await card.evaluate((el) => {
      const img = el.querySelector<HTMLElement>("[data-services-media] img")!;
      const veil = el.querySelector<HTMLElement>("[data-services-veil]")!;
      const reveal = el.querySelector<HTMLElement>("[data-services-reveal]")!;
      const desc = el.querySelector<HTMLElement>("[data-services-desc]")!;
      const explore = el.querySelector<HTMLElement>("[data-services-explore]")!;
      const arrow = el.querySelector<HTMLElement>("[data-services-arrow]")!;
      const arrowSvg = arrow.querySelector<SVGSVGElement>("svg")!;
      const veilTransform = getComputedStyle(veil).transform;
      const svgTransform = getComputedStyle(arrowSvg).transform;
      const veilT = new DOMMatrixReadOnly(veilTransform === "none" ? "" : veilTransform);
      const svgT = new DOMMatrixReadOnly(svgTransform === "none" ? "" : svgTransform);
      const imgTransform = getComputedStyle(img).transform;
      return {
        imgScale: imgTransform === "none" ? 1 : new DOMMatrixReadOnly(imgTransform).a,
        veilLift: veilT.f,
        revealOpacity: getComputedStyle(reveal).opacity,
        descVisible: desc.getBoundingClientRect().height > 0,
        exploreText: explore.textContent?.trim(),
        arrowBg: getComputedStyle(arrow).backgroundColor,
        arrowTurn: Math.round((Math.atan2(svgT.b, svgT.a) * 180) / Math.PI),
      };
    });

    expect(metrics.imgScale).toBeCloseTo(1.08, 2);
    expect(metrics.veilLift).toBeCloseTo(0, 0);
    expect(metrics.revealOpacity).toBe("1");
    expect(metrics.descVisible).toBe(true);
    expect(metrics.exploreText).toBe("Explore Residential");
    // The arrow fills cream and turns a further 45 degrees.
    expect(metrics.arrowBg).toBe("rgb(255, 241, 223)");
    expect(metrics.arrowTurn).toBe(45);
  });

  test("cards lean toward the cursor within four degrees", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const card = section(page).locator("[data-services-card]").first();
    const box = await card.boundingBox();
    if (!box) throw new Error("card is missing");
    await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.1);
    await page.mouse.move(box.x + box.width * 0.12, box.y + box.height * 0.12);

    const readTilt = () =>
      card.evaluate((el) => {
        const t = el.style.transform;
        return {
          x: Number(/rotateX\((-?[\d.]+)deg\)/.exec(t)?.[1] ?? 0),
          y: Number(/rotateY\((-?[\d.]+)deg\)/.exec(t)?.[1] ?? 0),
        };
      });

    await expect
      .poll(async () => {
        const tilt = await readTilt();
        return Math.abs(tilt.x) + Math.abs(tilt.y);
      })
      .toBeGreaterThan(1);

    const tilt = await readTilt();
    // The spec caps the tilt at 4 degrees in either direction.
    expect(Math.abs(tilt.x)).toBeLessThanOrEqual(4.001);
    expect(Math.abs(tilt.y)).toBeLessThanOrEqual(4.001);
  });

  test("index words brighten, dim their siblings and summon the photo preview", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const words = section(page).locator("[data-services-word]");
    const preview = section(page).locator("[data-services-preview]");
    await words.first().hover();

    await expect.poll(() => words.first().evaluate((el) => getComputedStyle(el).color)).toBe("rgb(255, 241, 223)");
    await expect.poll(() => words.nth(1).evaluate((el) => getComputedStyle(el).color)).toBe("rgba(255, 241, 223, 0.12)");

    // The 240x300 preview appears.
    await expect(preview).toBeVisible();
    const size = await preview.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return [rect.width, rect.height];
    });
    expect(size).toEqual([240, 300]);

    const shotState = () =>
      preview.evaluate((el) =>
        [...el.querySelectorAll<HTMLElement>("img")].map((img) => Number(getComputedStyle(img).opacity)),
      );
    await expect.poll(() => shotState().then((opacities) => opacities[0])).toBeGreaterThan(0.9);
    let opacities = await shotState();
    for (const opacity of opacities.slice(1)) expect(opacity).toBeLessThan(0.1);

    // Moving across the index swaps in that discipline's photo...
    const firstBox = (await preview.boundingBox())!;
    await words.nth(3).hover();
    await expect.poll(() => shotState().then((ops) => ops[3])).toBeGreaterThan(0.9);
    opacities = await shotState();
    for (const [i, opacity] of opacities.entries()) {
      if (i !== 3) expect(opacity).toBeLessThan(0.1);
    }

    // ...and the preview rides after the cursor with eased movement.
    await expect
      .poll(async () => {
        const moved = await preview.boundingBox();
        return moved ? Math.abs(moved.x - firstBox.x) + Math.abs(moved.y - firstBox.y) : 0;
      })
      .toBeGreaterThan(40);
  });

  test("index words drift in alternating directions as the page scrolls", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    const drift = () =>
      section(page).evaluate((root) =>
        [...root.querySelectorAll<HTMLElement>("[data-services-word]")].map((word) => {
          const rect = word.getBoundingClientRect();
          const t = getComputedStyle(word).transform;
          if (t === "none") return 0;
          return new DOMMatrixReadOnly(t).m41 / rect.width;
        }),
      );

    // At the top of the page the words hold their starting offsets.
    const before = await drift();
    expect(before[0]).toBeCloseTo(0.06, 1);
    expect(before[1]).toBeCloseTo(-0.06, 1);

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(async () => (await drift())[0]).toBeLessThan(-0.03);

    const after = await drift();
    expect(after[0]).toBeLessThan(0);
    expect(after[1]).toBeGreaterThan(0);
    expect(after[0]).toBeCloseTo(-0.06, 1);
    expect(after[1]).toBeCloseTo(0.06, 1);
  });
});

test.describe("services overview on mobile", () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: "no-preference" });

  test("cards become a peeking drag carousel with copy kept in view", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const track = section(page).locator("[data-services-cards]");
    const layout = await track.evaluate((el) => {
      const style = getComputedStyle(el);
      const card = el.querySelector<HTMLElement>("[data-services-card]")!;
      return {
        overflowX: style.overflowX,
        gap: style.gap,
        scrollable: el.scrollWidth > el.clientWidth + 10,
        cardRatio: card.getBoundingClientRect().width / el.clientWidth,
        descOpacity: getComputedStyle(card.querySelector<HTMLElement>("[data-services-reveal]")!).opacity,
      };
    });

    expect(layout.overflowX).toBe("auto");
    expect(layout.gap).toBe("16px");
    expect(layout.scrollable).toBe(true);
    // A peek of the next card: each card takes ~78% of the track.
    expect(layout.cardRatio).toBeCloseTo(0.78, 1);
    // No hover on touch: the copy stands revealed on the card.
    expect(layout.descOpacity).toBe("1");

    // Drag the carousel: the track pulls with the pointer.
    const box = (await track.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.8);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.8, { steps: 12 });
    await page.mouse.up();

    await expect
      .poll(() =>
        track.evaluate((el) => {
          const t = getComputedStyle(el).transform;
          return t === "none" ? 0 : Math.abs(new DOMMatrixReadOnly(t).m41);
        }),
      )
      .toBeGreaterThan(30);
  });

  test("index words stay static and navigate on tap", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const words = section(page).locator("[data-services-word]");
    await expect(words).toHaveCount(4);
    for (const [i, discipline] of disciplines.entries()) {
      await expect(words.nth(i)).toHaveAttribute("href", discipline.href);
    }

    // No floating preview on mobile.
    await expect(section(page).locator("[data-services-preview]")).toBeHidden();

    // Words hold their place: no scroll-driven drift below 768px.
    const drifts = await section(page).evaluate((root) =>
      [...root.querySelectorAll<HTMLElement>("[data-services-word]")].map(
        (word) => getComputedStyle(word).transform,
      ),
    );
    for (const transform of drifts) expect(transform).toBe("none");
  });
});

test.describe("services overview without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps all copy, photography and links in place", async ({ page, request }) => {
    const response = await request.get("/");
    const text = visibleText(await response.text());
    for (const copy of [headline, sub, allServices]) {
      expect(text).toContain(copy);
    }
    for (const discipline of disciplines) {
      expect(text).toContain(discipline.description);
      expect(text).toContain(`Explore ${discipline.name}`);
    }

    await page.goto("/");
    const services = section(page);
    await expect(services.getByRole("heading", { level: 2, name: headline })).toBeVisible();
    await expect(services.locator("[data-services-card]")).toHaveCount(4);
    await expect(services.locator("[data-services-word]")).toHaveCount(4);
    await expect(services.getByRole("link", { name: allServices })).toBeVisible();
    for (const discipline of disciplines) {
      await expect(services.getByRole("link", { name: `Explore ${discipline.name}` })).toBeVisible();
    }
  });
});

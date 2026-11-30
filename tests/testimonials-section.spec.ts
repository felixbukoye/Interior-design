import { expect, test, type Page } from "@playwright/test";

const headline = "In our clients' words";
const eyebrow = "Testimonials";
const quotes = [
  "They understood what we wanted before we could explain it. Our home feels like us, only better.",
  "Professional, creative and completely stress-free. The final result exceeded every expectation.",
];
const people = [
  { name: "Dr. Elise Moreau", role: "Founder & Principal Architect, Atelier Nord — Montreal, QC" },
  { name: "Sarah Whitfield", role: "Managing Director & CEO, Meridian & Co. — Toronto, ON" },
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

const section = (page: Page) => page.locator("[data-home-testimonials]");
const quoteEl = (page: Page) => page.locator("[data-testimonials-quote]");

/** Scroll the section into view and wait out its entrance. */
async function revealSection(page: Page) {
  await section(page).locator("[data-testimonials-photo]").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      section(page).evaluate((root) => {
        const photo = root.querySelector<HTMLElement>("[data-testimonials-photo]");
        const quote = root.querySelector<HTMLElement>("[data-testimonials-quote]");
        if (!photo || !quote) return false;
        return (
          !getComputedStyle(photo).clipPath.includes("100%") &&
          getComputedStyle(quote).opacity === "1"
        );
      }),
    )
    .toBe(true);
}

/** Let the slide transition run to completion before the next input. */
async function settle(page: Page) {
  await page.waitForTimeout(1600);
}

test.describe("testimonials content and layout", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("renders the exact copy", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    await expect(section(page).locator(".eyebrow")).toHaveText(eyebrow);
    await expect(
      section(page).getByRole("heading", { level: 2, name: headline }),
    ).toBeVisible();
    await expect(quoteEl(page)).toHaveText(quotes[0]);
    const attrib = section(page).locator("[data-attrib-slide]").first();
    await expect(attrib).toContainText(people[0].name);
    await expect(attrib).toContainText(people[0].role);
    await expect(section(page).locator("[data-testimonials-counter]")).toContainText("/ 02");
    await expect(section(page).locator("[data-counter-roll]")).toContainText("01");
    await expect(section(page).locator("[data-counter-roll]")).toContainText("02");
  });

  test("portrait panel on the left, quote column offset to the right", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    const layout = await section(page).evaluate((root) => {
      const rect = (selector: string) => {
        const el = root.querySelector<HTMLElement>(selector)!;
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return {
          left: box.left,
          right: box.right,
          top: box.top,
          width: box.width,
          height: box.height,
          radius: style.borderRadius,
          columns: style.gridTemplateColumns.split(" ").length,
        };
      };
      const photo = rect("[data-testimonials-photo]");
      const row = rect("[data-testimonials-row]");
      const quote = rect("[data-testimonials-quote]");
      return { photo, row, quote };
    });

    expect(layout.row.columns).toBe(12);
    // Left panel is 5 columns of a 4:5 portrait with a 6px radius.
    expect(layout.photo.width / layout.photo.height).toBeCloseTo(0.8, 1);
    expect(layout.photo.radius).toBe("6px");
    // The quote column is 6 columns, offset by one empty column.
    expect(layout.quote.width).toBeGreaterThan(layout.photo.width * 1.1);
    expect(layout.quote.width).toBeLessThan(layout.photo.width * 1.35);
    expect(layout.quote.left - layout.photo.right).toBeGreaterThan(50);
  });

  test("quote mark, quote text, attribution and controls hold their type", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    const type = await section(page).evaluate((root) => {
      const read = (selector: string) => {
        const style = getComputedStyle(root.querySelector<HTMLElement>(selector)!);
        return {
          fontSize: style.fontSize,
          lineHeight: style.lineHeight,
          color: style.color,
          family: style.fontFamily,
          style: style.fontStyle,
        };
      };
      const avatar = root.querySelector<HTMLElement>(".testimonials-avatar")!;
      const avatarStyle = getComputedStyle(avatar);
      const arrow = root.querySelector<HTMLElement>(".testimonials-arrow")!;
      const arrowStyle = getComputedStyle(arrow);
      const progress = root.querySelector<HTMLElement>(".testimonials-progress")!;
      const bar = root.querySelector<HTMLElement>("[data-testimonials-progress]")!;
      return {
        mark: read("[data-testimonials-mark]"),
        quote: read("[data-testimonials-quote]"),
        name: read(".testimonials-name"),
        role: read(".testimonials-role"),
        avatar: {
          width: avatarStyle.width,
          height: avatarStyle.height,
          radius: avatarStyle.borderRadius,
        },
        arrow: {
          width: arrowStyle.width,
          height: arrowStyle.height,
          radius: arrowStyle.borderRadius,
          count: root.querySelectorAll(".testimonials-arrow").length,
          barColor: getComputedStyle(bar).backgroundColor,
          trackHeight: getComputedStyle(progress).height,
        },
      };
    });

    // 56px gold Playfair Display italic quotation mark.
    expect(type.mark.fontSize).toBe("56px");
    expect(type.mark.style).toBe("italic");
    expect(type.mark.color).toBe("rgb(181, 138, 79)");
    expect(type.mark.family).toMatch(/playfair|georgia/i);
    // Quote 28px/40px cream.
    expect(type.quote.fontSize).toBe("28px");
    expect(type.quote.lineHeight).toBe("40px");
    expect(type.quote.color).toBe("rgb(255, 241, 223)");
    // Attribution: 18px name, 14px muted role over a 48px circular avatar.
    expect(type.name.fontSize).toBe("18px");
    expect(type.role.fontSize).toBe("14px");
    expect(type.role.color).toContain("0.62");
    expect(type.avatar).toEqual({ width: "48px", height: "48px", radius: "50%" });
    // Prev/next circle arrows, a counter and a thin gold progress line.
    expect(type.arrow.count).toBe(2);
    expect(type.arrow.width).toBe("44px");
    expect(type.arrow.height).toBe("44px");
    expect(type.arrow.radius).toBe("50%");
    expect(type.arrow.trackHeight).toBe("1px");
    expect(type.arrow.barColor).toBe("rgb(181, 138, 79)");
  });

  test("the gold arc is a 360px circle cropped by the top-right corner", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    const arc = await section(page).evaluate((root) => {
      const frame = root.getBoundingClientRect();
      const arcBox = root
        .querySelector<HTMLElement>("[data-testimonials-arc]")!
        .getBoundingClientRect();
      return {
        width: arcBox.width,
        height: arcBox.height,
        arcRight: arcBox.right,
        arcTop: arcBox.top,
        frameRight: frame.right,
        frameTop: frame.top,
      };
    });

    expect(arc.width).toBeCloseTo(360, 0);
    expect(arc.height).toBeCloseTo(360, 0);
    // Partly cropped: the arc spills past the section's top and right edges.
    expect(arc.arcRight).toBeGreaterThan(arc.frameRight);
    expect(arc.arcTop).toBeLessThan(arc.frameTop);
  });

  test("the second slide is staged but hidden, and controls work instantly", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);

    const staged = await section(page).evaluate((root) => {
      const photos = [...root.querySelectorAll<HTMLElement>("[data-photo-slide]")];
      const attribs = [...root.querySelectorAll<HTMLElement>("[data-attrib-slide]")];
      const bar = root.querySelector<HTMLElement>("[data-testimonials-progress]")!;
      const matrix = (el: HTMLElement) => {
        const transform = getComputedStyle(el).transform;
        if (!transform || transform === "none") return { a: 1, f: 0 };
        const m = new DOMMatrixReadOnly(transform);
        return { a: m.a, f: m.f };
      };
      return {
        photoOne: getComputedStyle(photos[1]).clipPath,
        attribOne: getComputedStyle(attribs[1]).visibility,
        barScale: matrix(bar).a,
      };
    });
    expect(staged.photoOne).toContain("100%");
    expect(staged.attribOne).toBe("hidden");
    // No autoplay under reduced motion: the progress line never fills.
    expect(staged.barScale).toBe(0);

    await section(page).locator("[data-testimonials-next]").click();
    await expect(quoteEl(page)).toHaveText(quotes[1]);
    const moved = await section(page).evaluate((root) => {
      const attribs = [...root.querySelectorAll<HTMLElement>("[data-attrib-slide]")];
      const roll = root.querySelector<HTMLElement>("[data-counter-roll]")!;
      const transform = getComputedStyle(roll).transform;
      const f = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).f;
      return {
        attribZero: getComputedStyle(attribs[0]).visibility,
        attribOne: getComputedStyle(attribs[1]).visibility,
        rollOffset: f,
      };
    });
    expect(moved.attribZero).toBe("hidden");
    expect(moved.attribOne).toBe("visible");
    expect(moved.rollOffset).toBeLessThan(0);
  });
});

test.describe("testimonials slider", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });

  test("the arrows, keyboard and swipe step through the quotes", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);
    // Hovering the slider keeps autoplay out of the way.
    await section(page).locator("[data-testimonials-photo]").hover();
    await expect(quoteEl(page)).toHaveText(quotes[0]);

    // The quotation mark scales in with an elastic ease on every slide.
    const markScales = async () =>
      section(page).evaluate((root) => {
        const mark = root.querySelector<HTMLElement>("[data-testimonials-mark]")!;
        const transform = getComputedStyle(mark).transform;
        return transform === "none" ? 1 : new DOMMatrixReadOnly(transform).a;
      });

    await section(page).locator("[data-testimonials-next]").click();
    const scales: number[] = [await markScales()];
    for (let i = 0; i < 6; i += 1) {
      await page.waitForTimeout(70);
      scales.push(await markScales());
    }
    expect(scales.some((scale) => scale < 0.97 || scale > 1.03)).toBe(true);

    await expect(quoteEl(page)).toHaveText(quotes[1]);
    const forward = await section(page).evaluate((root) => {
      const photos = [...root.querySelectorAll<HTMLElement>("[data-photo-slide]")];
      const attribs = [...root.querySelectorAll<HTMLElement>("[data-attrib-slide]")];
      const roll = root.querySelector<HTMLElement>("[data-counter-roll]")!;
      const transform = getComputedStyle(roll).transform;
      return {
        photoOne: getComputedStyle(photos[1]).clipPath,
        photoOneZ: getComputedStyle(photos[1]).zIndex,
        attribOne: getComputedStyle(attribs[1]).visibility,
        rollOffset: transform === "none" ? 0 : new DOMMatrixReadOnly(transform).f,
      };
    });
    // The incoming photograph has wiped in and now sits on top.
    expect(forward.photoOne).not.toContain("100%");
    expect(forward.photoOneZ).toBe("2");
    expect(forward.attribOne).toBe("visible");
    expect(forward.rollOffset).toBeLessThan(0);
    await settle(page);

    // Keyboard arrows wrap through the pair.
    await page.keyboard.press("ArrowRight");
    await expect(quoteEl(page)).toHaveText(quotes[0]);
    await settle(page);
    await page.keyboard.press("ArrowLeft");
    await expect(quoteEl(page)).toHaveText(quotes[1]);
    await settle(page);

    // A leftward swipe steps forward again.
    await section(page).locator("[data-testimonials-controls]").scrollIntoViewIfNeeded();
    const controls = await section(page).locator("[data-testimonials-controls]").boundingBox();
    if (!controls) throw new Error("controls not found");
    await page.mouse.move(controls.x + controls.width / 2, controls.y + controls.height / 2);
    await page.mouse.down();
    await page.mouse.move(controls.x + controls.width / 2 - 120, controls.y + controls.height / 2, {
      steps: 8,
    });
    await page.mouse.up();
    await expect(quoteEl(page)).toHaveText(quotes[0]);
  });

  test("autoplay ticks across the progress line and pauses on hover", async ({ page }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    // Park the viewport so a point above the section is outside it.
    await page.evaluate(() => {
      const el = document.querySelector("[data-home-testimonials]");
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 300);
    });

    const barScale = () =>
      section(page).evaluate((root) => {
        const bar = root.querySelector<HTMLElement>("[data-testimonials-progress]")!;
        const transform = getComputedStyle(bar).transform;
        return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).a;
      });

    await expect.poll(barScale).toBeGreaterThan(0.08);

    // Hovering freezes the line.
    await section(page).locator("[data-testimonials-quote]").hover();
    const frozen = await barScale();
    await page.waitForTimeout(900);
    expect(await barScale()).toBeCloseTo(frozen, 5);

    // Leaving resumes it.
    await page.mouse.move(200, 40);
    await expect.poll(barScale).toBeGreaterThan(frozen + 0.08);

    // After its seven seconds the slider advances on its own.
    await expect(quoteEl(page)).toHaveText(quotes[1], { timeout: 15_000 });
  });

  test("the arc turns slowly, counter-rotates on scroll and the photo parallaxes", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const transforms = () =>
      section(page).evaluate((root) => {
        const arc = root.querySelector<HTMLElement>("[data-testimonials-arc]")!;
        const svg = root.querySelector<HTMLElement>("[data-testimonials-arc-svg]")!;
        const img = root.querySelector<HTMLElement>("[data-photo-img]")!;
        return {
          arc: getComputedStyle(arc).transform,
          svg: getComputedStyle(svg).transform,
          img: getComputedStyle(img).transform,
        };
      });

    // The arc spins on its own clock...
    const first = await transforms();
    await page.waitForTimeout(900);
    const second = await transforms();
    expect(second.svg).not.toBe(first.svg);
    // ...while the wrapper counter-rotates with the scroll and the photo
    // parallaxes inside its frame.
    await page.evaluate(() => window.scrollBy(0, 500));
    await expect.poll(async () => (await transforms()).arc).not.toBe(second.arc);
    const scrolled = await transforms();
    expect(scrolled.img).not.toBe(second.img);
    expect(scrolled.arc).not.toBe(scrolled.svg);
  });
});

test.describe("testimonials on mobile", () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: "no-preference" });

  test("image stacks on top at 4:3 with the quote below and the arrows under it", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForIntro(page);
    await revealSection(page);

    const layout = await section(page).evaluate((root) => {
      const box = (selector: string) => {
        const rect = root.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
        const style = getComputedStyle(root.querySelector<HTMLElement>(selector)!);
        return {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          fontSize: style.fontSize,
          lineHeight: style.lineHeight,
        };
      };
      return {
        photo: box("[data-testimonials-photo]"),
        quote: box("[data-testimonials-quote]"),
        controls: box("[data-testimonials-controls]"),
      };
    });

    expect(layout.photo.top).toBeLessThan(layout.quote.top);
    expect(layout.photo.width / layout.photo.height).toBeCloseTo(4 / 3, 1);
    expect(layout.quote.fontSize).toBe("22px");
    expect(layout.quote.lineHeight).toBe("32px");
    expect(layout.controls.top).toBeGreaterThanOrEqual(layout.quote.bottom);
  });
});

test.describe("testimonials without JavaScript", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "reduce" });

  test("keeps the copy, the avatar and the controls in place", async ({ page }) => {
    await page.goto("/");
    await expect(
      section(page).getByRole("heading", { level: 2, name: headline }),
    ).toBeVisible();
    await expect(quoteEl(page)).toHaveText(quotes[0]);
    const attrib = section(page).locator("[data-attrib-slide]").first();
    await expect(attrib).toContainText(people[0].name);
    await expect(attrib.locator(".testimonials-avatar img")).toBeVisible();
    await expect(section(page).locator("[data-testimonials-prev]")).toBeVisible();
    await expect(section(page).locator("[data-testimonials-next]")).toBeVisible();
  });
});

import { expect, test, type Page } from "@playwright/test";

const muscleGroup = (page: Page, slug: string) =>
  page.locator(`[data-muscle="${slug}"]`);

const musclePath = (page: Page, slug: string) =>
  page.locator(`[data-muscle="${slug}"] path`).first();

test("detailed front and back muscles select matching routines", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".map-panel").scrollIntoViewIfNeeded();

  // Default state: Custom pill active, heading remains "No focus area selected", Reset disabled
  await expect(
    page.getByRole("button", { name: "Custom", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".routine-state-head h3")).toHaveText(
    "No focus area selected",
  );
  await expect(
    page.getByRole("button", { name: "Reset", exact: true }),
  ).toBeDisabled();
  await expect(page.locator(".selected-muscles-empty")).toHaveText(
    "Click muscles on the map or pick a preset",
  );

  const frontSlugs = [
    "neck",
    "deltoids",
    "chest",
    "biceps",
    "forearm",
    "obliques",
    "abs",
    "quadriceps",
    "adductors",
    "tibialis",
  ];

  for (const slug of frontSlugs) {
    await expect(muscleGroup(page, slug)).toHaveCount(1);
  }

  const shouldersPath = musclePath(page, "deltoids");
  const manChestPath = await musclePath(page, "chest").getAttribute("d");

  const defaultFill = await shouldersPath.evaluate(
    (path) => getComputedStyle(path).fill,
  );

  await shouldersPath.scrollIntoViewIfNeeded();
  const hoverPoint = await shouldersPath.evaluate((path) => {
    if (!(path instanceof SVGPathElement)) {
      throw new Error("Muscle region is not an SVG path");
    }
    const bounds = path.getBBox();
    const matrix = path.getScreenCTM();
    if (!matrix) throw new Error("Muscle region has no screen transform");

    for (let row = 1; row < 20; row += 1) {
      for (let column = 1; column < 20; column += 1) {
        const point = new DOMPoint(
          bounds.x + (bounds.width * column) / 20,
          bounds.y + (bounds.height * row) / 20,
        );
        if (path.isPointInFill(point)) {
          return {
            x: matrix.a * point.x + matrix.c * point.y + matrix.e,
            y: matrix.b * point.x + matrix.d * point.y + matrix.f,
          };
        }
      }
    }

    throw new Error("No point found inside muscle region");
  });

  await page.mouse.move(hoverPoint.x, hoverPoint.y);
  await expect
    .poll(() => shouldersPath.evaluate((path) => getComputedStyle(path).fill))
    .not.toBe(defaultFill);
  await expect(shouldersPath).toHaveCSS("fill-opacity", "1");
  await page.mouse.move(0, 0);

  // Capture Man's hair path before switching
  const manHairPath = await musclePath(page, "hair").getAttribute("d");

  // Switch to Woman and verify female geometry + ponytail hair path
  await page.getByRole("button", { name: "Woman", exact: true }).click();
  const womanChestPath = await musclePath(page, "chest").getAttribute("d");
  expect(womanChestPath).not.toBe(manChestPath);
  await expect(muscleGroup(page, "hair")).toHaveCount(1);
  const womanHairPath = await musclePath(page, "hair").getAttribute("d");
  expect(womanHairPath).not.toBe(manHairPath);

  // Switch back to Man
  await page.getByRole("button", { name: "Man", exact: true }).click();

  // Verify Neck, Adductors, and Tibialis highlight exact paths and auto-match region category
  await musclePath(page, "neck").click({ force: true });
  await expect(page.locator(".routine-state-head h3")).toHaveText("Upper Body");
  await expect(muscleGroup(page, "neck")).toHaveAttribute("data-active", "true");
  await expect(muscleGroup(page, "trapezius")).toHaveAttribute(
    "data-active",
    "false",
  );
  await musclePath(page, "neck").click({ force: true });

  await musclePath(page, "adductors").click({ force: true });
  await expect(page.locator(".routine-state-head h3")).toHaveText("Lower Body");
  await expect(muscleGroup(page, "adductors")).toHaveAttribute(
    "data-active",
    "true",
  );
  await musclePath(page, "adductors").click({ force: true });

  await musclePath(page, "tibialis").click({ force: true });
  await expect(page.locator(".routine-state-head h3")).toHaveText("Lower Body");
  await expect(muscleGroup(page, "tibialis")).toHaveAttribute(
    "data-active",
    "true",
  );
  await expect(muscleGroup(page, "calves")).toHaveAttribute(
    "data-active",
    "false",
  );
  await musclePath(page, "tibialis").click({ force: true });

  // Select Chest (Upper Body only) -> highlights Upper Body preset and shows "Upper Body"
  await musclePath(page, "chest").click({ force: true });
  await expect(page.locator(".routine-state-head h3")).toHaveText("Upper Body");
  await expect(
    page.getByRole("button", { name: "Upper Body", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(muscleGroup(page, "chest")).toHaveAttribute(
    "data-active",
    "true",
  );

  // Switch orientation to Back inside side-by-side Model/Orientation row
  await page
    .locator(".model-orientation-row")
    .getByRole("button", { name: "Back", exact: true })
    .click();
  await expect(muscleGroup(page, "hair")).toHaveCount(1);

  const backSlugs = [
    "deltoids",
    "trapezius",
    "triceps",
    "forearm",
    "lower-back",
    "upper-back",
    "gluteal",
    "hamstring",
    "calves",
  ];

  for (const slug of backSlugs) {
    await expect(muscleGroup(page, slug)).toHaveCount(1);
  }

  const trapezius = muscleGroup(page, "trapezius");
  await musclePath(page, "trapezius").click({ force: true });

  // Both Chest and Upper Trapezius are Upper Body -> stays "Upper Body"
  await expect(page.locator(".routine-state-head h3")).toHaveText("Upper Body");
  await expect(trapezius).toHaveAttribute("data-active", "true");

  await page.getByRole("button", { name: "Generate workout routine" }).click();
  await expect(page.locator(".routine-results")).toBeVisible();
});

test("multiple muscle groups combine into categories or Custom and can be removed or reset", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#explore").scrollIntoViewIfNeeded();

  // Single Upper Body muscle -> auto-selects Upper Body
  await musclePath(page, "biceps").click({ force: true });
  await expect(page.locator(".routine-state-head h3")).toHaveText("Upper Body");
  await expect(page.locator(".selected-muscle")).toHaveCount(1);

  // Clicking Biceps again toggles it off -> returns to Custom & "No focus area selected"
  await musclePath(page, "biceps").click({ force: true });
  await expect(page.locator(".routine-state-head h3")).toHaveText(
    "No focus area selected",
  );
  await expect(
    page.getByRole("button", { name: "Custom", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");

  // Removing chip via × button works cleanly
  await musclePath(page, "biceps").click({ force: true });
  await page.getByRole("button", { name: "Remove Biceps focus" }).click();
  await expect(page.locator(".routine-state-head h3")).toHaveText(
    "No focus area selected",
  );

  // Full Body preset toggles on and off
  await page.getByRole("button", { name: "Full Body", exact: true }).click();
  await expect(page.locator(".routine-state-head h3")).toHaveText("Full Body");
  await expect(page.locator(".selected-muscle")).toHaveCount(0);
  await expect(page.locator(".selected-muscles-empty")).toHaveText(
    "All body regions targeted",
  );
  await page.getByRole("button", { name: "Full Body", exact: true }).click();
  await expect(page.locator(".routine-state-head h3")).toHaveText(
    "No focus area selected",
  );

  // Multi-region selection (Chest + Abs = Upper Body + Core) -> switches to "Custom"
  await musclePath(page, "chest").click({ force: true });
  await musclePath(page, "abs").click({ force: true });

  await expect(page.locator(".routine-state-head h3")).toHaveText("Custom");
  await expect(
    page.getByRole("button", { name: "Custom", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(muscleGroup(page, "chest")).toHaveAttribute(
    "data-active",
    "true",
  );
  await expect(muscleGroup(page, "abs")).toHaveAttribute("data-active", "true");
  await expect(page.locator(".selected-muscle")).toHaveCount(2);

  // Reset button clears all selected muscles immediately
  const resetBtn = page.getByRole("button", { name: "Reset", exact: true });
  await expect(resetBtn).toBeEnabled();
  await resetBtn.click();
  await expect(page.locator(".selected-muscle")).toHaveCount(0);
  await expect(page.locator(".routine-state-head h3")).toHaveText(
    "No focus area selected",
  );
  await expect(resetBtn).toBeDisabled();

  // Re-select and generate routine
  await musclePath(page, "chest").click({ force: true });
  await musclePath(page, "abs").click({ force: true });
  await page.getByRole("button", { name: "Generate workout routine" }).click();
  await expect(page.locator(".routine-results")).toBeVisible();
  await expect(page.locator(".routine-results-head")).toContainText("Custom");
});

test("Core preset, Name auto-capitalization, and InfoTip popover work as expected", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#explore").scrollIntoViewIfNeeded();

  // Core preset populates Core muscles and sets heading to "Core"
  const coreBtn = page.getByRole("button", { name: "Core", exact: true });
  await coreBtn.click();
  await expect(coreBtn).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".routine-state-head h3")).toHaveText("Core");
  await expect(page.locator(".selected-muscle")).toHaveCount(3);

  // Training Type InfoTip opens cleanly with intact "View Glossary" button
  const trainingInfoTrigger = page
    .locator(".label-with-info")
    .filter({ hasText: "TRAINING TYPE" })
    .locator(".info-tip > button")
    .first();
  await trainingInfoTrigger.click();
  await expect(
    page.getByRole("button", { name: "View Glossary" }),
  ).toBeVisible();

  // Name input auto-capitalizes words and carries over to Sign up modal
  const nameInput = page.getByLabel("Name");
  await nameInput.fill("ramila jabien");
  await expect(nameInput).toHaveValue("Ramila Jabien");

  await page.getByRole("button", { name: "Sign up", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Username")).toHaveValue("Ramila Jabien");
});

test("focus presets and training type modal work on desktop and mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.locator("#explore").scrollIntoViewIfNeeded();

  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);

  const upperBody = page.getByRole("button", {
    name: "Upper Body",
    exact: true,
  });
  await upperBody.click();
  await expect(upperBody).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".routine-state-head h3")).toHaveText("Upper Body");

  const lowerBody = page.getByRole("button", {
    name: "Lower Body",
    exact: true,
  });
  await lowerBody.click();
  await expect(lowerBody).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".routine-state-head h3")).toHaveText("Lower Body");

  // Training Type popup preview + Proceed confirmation
  await page
    .getByRole("button", { name: "Strength Building", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("4 sets × 4–6 repetitions");
  await dialog.getByRole("button", { name: "Proceed", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Strength Building", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
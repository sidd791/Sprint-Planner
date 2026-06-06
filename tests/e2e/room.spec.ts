import { test, expect } from "@playwright/test";

test.describe("WealthAI Sprint Planner E2E Flow", () => {
  test("should allow creating a room, setting display name, casting card, and revealing stats", async ({
    page,
  }) => {
    // 1. Navigate to landing page
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("WealthAI");
    await expect(page.locator("h1")).toContainText("Sprint Planner");

    // 2. Create room via form submission
    await page.fill('input[placeholder="e.g. Sprint 24 Planning"]', "Automated E2E Room");
    await page.click('button:has-text("Create Room")');

    // 3. Verify client is redirected to room parameter path
    await page.waitForURL(/\/room\/[A-Z0-9]{6}/);

    // 4. Verify name submission form is displayed
    await expect(page.locator("h1")).toContainText("Workspace Join");

    // 5. Submit display name
    await page.fill('input[placeholder="e.g. Richard Hendricks"]', "Test Engineer");
    await page.click('button:has-text("Enter Planning Workspace")');

    // 6. Verify room page elements loaded with default round
    await expect(page.locator("h1")).toContainText("Automated E2E Room");
    await expect(page.locator("h2")).toContainText("User can reset password");

    // 7. Click to vote "5" story points card
    const card = page.getByTestId("card-5");
    await card.click();

    // 8. Confirm vote checkmark shows up
    await expect(page.locator("span:has-text('Voted')")).toBeVisible();

    // 9. Reveal the cards to calculate statistical values
    await page.click('button:has-text("Reveal Votes")');

    // 10. Verify final calculation summaries appear
    await expect(page.locator("span:has-text('Average')")).toBeVisible();
    await expect(page.locator("span:has-text('Median')")).toBeVisible();
  });
});

# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: room.spec.ts >> WealthAI Sprint Planner E2E Flow >> should allow creating a room, setting display name, casting card, and revealing stats
- Location: tests/e2e/room.spec.ts:4:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForURL: Test timeout of 30000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - banner [ref=e4]:
      - generic [ref=e5]:
        - img [ref=e7]
        - generic [ref=e9]:
          - generic [ref=e10]: WealthAI
          - generic [ref=e11]: Sprint Planner
      - button "Toggle theme" [ref=e12] [cursor=pointer]:
        - img [ref=e13]
    - main [ref=e15]:
      - generic [ref=e16]:
        - generic [ref=e18]: ✨ Realtime Planning Poker
        - heading "WealthAI Sprint Planner" [level=1] [ref=e19]
        - paragraph [ref=e20]: Fast, collaborative sprint estimation for modern engineering teams. Cast votes, reveal cards, and align story points in real-time.
      - generic [ref=e21]:
        - generic [ref=e22]:
          - generic [ref=e23]:
            - img [ref=e25]
            - heading "Create a Planning Room" [level=2] [ref=e28]
            - paragraph [ref=e29]: Initialize a secure session and invite your engineers to start voting instantly.
          - generic [ref=e30]:
            - generic [ref=e31]:
              - generic [ref=e32]: Room Name / Sprint Title
              - textbox "e.g. Sprint 24 Planning" [ref=e33]: Automated E2E Room
            - button "Create Room" [ref=e34] [cursor=pointer]:
              - generic [ref=e35]: Create Room
              - img [ref=e36]
        - generic [ref=e39]:
          - generic [ref=e40]:
            - img [ref=e42]
            - heading "Join Existing Room" [level=2] [ref=e47]
            - paragraph [ref=e48]: Enter a 6-character room code shared by your Scrum Master to join the active session.
          - generic [ref=e49]:
            - generic [ref=e50]:
              - generic [ref=e51]: 6-Digit Room Code
              - textbox "e.g. ABCD12" [ref=e52]
            - button "Join Room" [ref=e53] [cursor=pointer]:
              - generic [ref=e54]: Join Room
              - img [ref=e55]
      - generic [ref=e58]:
        - generic [ref=e59]:
          - heading "Real-time" [level=4] [ref=e60]
          - paragraph [ref=e61]: Websocket connection
        - generic [ref=e62]:
          - heading "No Login" [level=4] [ref=e63]
          - paragraph [ref=e64]: Instant developer access
        - generic [ref=e65]:
          - heading "Secured" [level=4] [ref=e66]
          - paragraph [ref=e67]: Self-destructing rooms
        - generic [ref=e68]:
          - heading "Aesthetic" [level=4] [ref=e69]
          - paragraph [ref=e70]: Premium dark & light UX
    - contentinfo [ref=e71]: © 2026 WealthAI. All rights reserved.
  - generic [ref=e76] [cursor=pointer]:
    - button "Open Next.js Dev Tools" [ref=e77]:
      - img [ref=e78]
    - generic [ref=e82]:
      - button "Open issues overlay" [ref=e83]:
        - generic [ref=e84]:
          - generic [ref=e85]: "0"
          - generic [ref=e86]: "1"
        - generic [ref=e87]: Issue
      - button "Collapse issues badge" [ref=e88]:
        - img [ref=e89]
  - alert [ref=e91]
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | 
  3  | test.describe("WealthAI Sprint Planner E2E Flow", () => {
  4  |   test("should allow creating a room, setting display name, casting card, and revealing stats", async ({
  5  |     page,
  6  |   }) => {
  7  |     // 1. Navigate to landing page
  8  |     await page.goto("/");
  9  |     await expect(page.locator("h1")).toContainText("WealthAI");
  10 |     await expect(page.locator("h1")).toContainText("Sprint Planner");
  11 | 
  12 |     // 2. Create room via form submission
  13 |     await page.fill('input[placeholder="e.g. Sprint 24 Planning"]', "Automated E2E Room");
  14 |     await page.click('button:has-text("Create Room")');
  15 | 
  16 |     // 3. Verify client is redirected to room parameter path
> 17 |     await page.waitForURL(/\/room\/[A-Z0-9]{6}/);
     |                ^ Error: page.waitForURL: Test timeout of 30000ms exceeded.
  18 | 
  19 |     // 4. Verify name submission form is displayed
  20 |     await expect(page.locator("h1")).toContainText("Workspace Join");
  21 | 
  22 |     // 5. Submit display name
  23 |     await page.fill('input[placeholder="e.g. Richard Hendricks"]', "Test Engineer");
  24 |     await page.click('button:has-text("Enter Planning Workspace")');
  25 | 
  26 |     // 6. Verify room page elements loaded with default round
  27 |     await expect(page.locator("h1")).toContainText("Automated E2E Room");
  28 |     await expect(page.locator("h2")).toContainText("User can reset password");
  29 | 
  30 |     // 7. Click to vote "5" story points card
  31 |     const card = page.getByTestId("card-5");
  32 |     await card.click();
  33 | 
  34 |     // 8. Confirm vote checkmark shows up
  35 |     await expect(page.locator("span:has-text('Voted')")).toBeVisible();
  36 | 
  37 |     // 9. Reveal the cards to calculate statistical values
  38 |     await page.click('button:has-text("Reveal Votes")');
  39 | 
  40 |     // 10. Verify final calculation summaries appear
  41 |     await expect(page.locator("span:has-text('Average')")).toBeVisible();
  42 |     await expect(page.locator("span:has-text('Median')")).toBeVisible();
  43 |   });
  44 | });
  45 | 
```
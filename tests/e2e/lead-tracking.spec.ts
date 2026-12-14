import { expect, test, type Page } from "@playwright/test";

// What the contact form tells Google Analytics, and when.
//
// The form calls window.gtag("event", "generate_lead", …) once, after /api/contact has answered 2xx, and never
// for a request that fails, that is refused, or that a script sent through the hidden "website" field (the API
// answers those 200 and stores nothing). The analytics client itself only exists after a visitor allows
// analytics, so these tests put a stand-in gtag on the page and read what it was given: no Google request is made
// and no GA4 id is needed.

type Call = unknown[];

async function openForm(page: Page, answer: { status: number; body?: unknown; abort?: boolean; delayMs?: number }) {
  await page.addInitScript(() => {
    // "Essential only": the cookie banner stays away, and the real analytics client is never loaded.
    window.localStorage.setItem("infeara-consent", "essential");
    const calls: unknown[][] = [];
    (window as unknown as { __gtagCalls: unknown[][] }).__gtagCalls = calls;
    (window as unknown as { gtag: (...args: unknown[]) => void }).gtag = (...args) => {
      calls.push(args);
    };
  });

  const posts: Record<string, unknown>[] = [];
  await page.route("**/api/contact", async (route) => {
    posts.push(route.request().postDataJSON());
    if (answer.abort) return route.abort("failed");
    if (answer.delayMs) await new Promise((resolve) => setTimeout(resolve, answer.delayMs));
    return route.fulfill({
      status: answer.status,
      contentType: "application/json",
      body: JSON.stringify(answer.body ?? { ok: true }),
    });
  });

  await page.goto("/contact");
  await page.locator("#name").fill("Test Person");
  await page.locator("#email").fill("test@example.com");
  await page.locator("#message").fill("A test enquiry about managed IT support for twenty users.");
  await page.locator("#consent").check();
  return posts;
}

const leadEvents = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { __gtagCalls: Call[] }).__gtagCalls.filter((call) => call[0] === "event" && call[1] === "generate_lead"),
  );

test("an accepted enquiry sends one generate_lead, after the answer, with no personal data", async ({ page }) => {
  const posts = await openForm(page, { status: 202, delayMs: 400 });
  await page.getByRole("button", { name: /send enquiry/i }).click();

  // While the request is still open nothing has been counted.
  await expect(page.getByRole("button", { name: /sending/i })).toBeVisible();
  expect(await leadEvents(page)).toHaveLength(0);

  await expect(page.getByText("Thank you — your request is with us.")).toBeVisible();
  const events = await leadEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0][2]).toEqual({ method: "contact_form", page_path: "/contact" });
  expect(posts).toHaveLength(1);
});

for (const answer of [
  { label: "validation refused (422)", status: 422, body: { error: "invalid" } },
  { label: "database unavailable (503)", status: 503, body: { error: "unavailable" } },
  { label: "rate limited (429)", status: 429, body: { error: "rate_limited" } },
]) {
  test(`no generate_lead when the API answers ${answer.label}`, async ({ page }) => {
    await openForm(page, answer);
    await page.getByRole("button", { name: /send enquiry/i }).click();
    await expect(page.getByText(/could not submit your enquiry/i)).toBeVisible();
    expect(await leadEvents(page)).toHaveLength(0);

    // The visitor can try again, and a later success is counted once.
    await page.unroute("**/api/contact");
    await page.route("**/api/contact", (route) => route.fulfill({ status: 202, contentType: "application/json", body: '{"ok":true}' }));
    await page.getByRole("button", { name: /send enquiry/i }).click();
    await expect(page.getByText("Thank you — your request is with us.")).toBeVisible();
    expect(await leadEvents(page)).toHaveLength(1);
  });
}

test("no generate_lead when the network fails", async ({ page }) => {
  await openForm(page, { status: 0, abort: true });
  await page.getByRole("button", { name: /send enquiry/i }).click();
  await expect(page.getByText(/could not submit your enquiry/i)).toBeVisible();
  expect(await leadEvents(page)).toHaveLength(0);
});

test("two submissions inside one task send one enquiry and one generate_lead", async ({ page }) => {
  const posts = await openForm(page, { status: 202, delayMs: 300 });
  await page.evaluate(() => {
    const form = document.querySelector("form") as HTMLFormElement;
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(page.getByText("Thank you — your request is with us.")).toBeVisible();
  expect(posts).toHaveLength(1);
  expect(await leadEvents(page)).toHaveLength(1);
});

test("a request that filled the hidden field is not counted as a lead", async ({ page }) => {
  // The API answers such a request 200 and stores nothing, so the form looks successful to the sender.
  const posts = await openForm(page, { status: 200, body: { ok: true } });
  await page.evaluate(() => {
    (document.querySelector('input[name="website"]') as HTMLInputElement).value = "http://spam.example";
  });
  await page.getByRole("button", { name: /send enquiry/i }).click();
  await expect(page.getByText("Thank you — your request is with us.")).toBeVisible();
  expect(posts).toHaveLength(1);
  expect(posts[0].website).toBe("http://spam.example");
  expect(await leadEvents(page)).toHaveLength(0);
});

test.describe("a form sent before the page's script has run", () => {
  // The browser sends a form with no method by GET, which writes every field into the address, and from there into
  // the history, the server logs and the page address Google Analytics is given. Switching JavaScript off is the same
  // as clicking before the script has loaded.
  test.use({ javaScriptEnabled: false });

  test("does not put the name, email or message in the address", async ({ page }) => {
    await page.goto("/contact");
    await page.locator("#name").fill("Test Person");
    await page.locator("#email").fill("test@example.com");
    await page.locator("#message").fill("A test enquiry about managed IT support for twenty users.");
    await page.locator("#consent").check();
    await Promise.all([page.waitForLoadState("load"), page.getByRole("button", { name: /send enquiry/i }).click()]);

    const url = new URL(page.url());
    expect(url.pathname).toBe("/contact");
    expect(url.search).toBe("");
    expect(page.url()).not.toContain("example.com");
  });
});

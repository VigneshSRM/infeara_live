import { expect, test } from "@playwright/test";
import { formatPostDate, listBlogPosts } from "../../lib/content/blogs";
import { insights } from "../../lib/content/insights";

const publicRoutes = [
  "/",
  "/about",
  "/approach",
  "/why-infeara",
  "/case-studies",
  "/partners",
  "/careers",
  "/careers/opportunities",
  "/contact",
  "/faq",
  "/sla",
  "/thank-you",
  "/services",
  "/services/managed-it",
  "/services/it-infrastructure",
  "/services/it-facility-management",
  "/services/outsourcing-remote-support",
  "/services/network-engineering",
  "/services/cybersecurity",
  "/services/cybersecurity/vulnerability-assessment",
  "/services/cybersecurity/penetration-testing",
  "/services/cybersecurity/threat-modeling",
  "/services/cybersecurity/threat-analysis",
  "/services/cloud-datacenter",
  "/services/cloud-datacenter/cloud-ai-data-services",
  "/services/cloud-datacenter/managed-cloud-support-msp",
  "/services/cloud-datacenter/cloud-cost-optimization",
  "/services/cloud-datacenter/cloud-disaster-recovery-business-continuity",
  "/services/cloud-datacenter/cloud-monitoring-management",
  "/services/cloud-datacenter/cloud-application-hosting",
  "/services/cloud-datacenter/cloud-devops-automation",
  "/services/turnkey-projects",
  "/services/ai-automations",
  "/services/ai-automations/ai-chatbot-development",
  "/services/ai-automations/ai-callers-development",
  "/services/ai-automations/llm-development",
  "/services/ai-automations/it-infrastructure-ai-automations",
  "/services/application-development",
  "/services/application-development/web-application-development",
  "/services/application-development/website-development",
  "/services/application-development/mobile-application-development",
  "/industries",
  "/industries/banking-financial-services",
  "/industries/healthcare",
  "/industries/manufacturing",
  "/industries/retail-ecommerce",
  "/industries/education",
  "/industries/logistics-transportation",
  "/industries/professional-services",
  "/industries/enterprise-offices",
  "/insights",
  "/insights/what-managed-it-actually-covers",
  "/insights/three-questions-before-a-cloud-migration",
  "/insights/a-backup-is-not-a-recovery-plan",
  "/blogs",
  // Read from the content module, so replacing the starter posts does not break this list.
  ...listBlogPosts().map((post) => `/blogs/${post.slug}`),
  "/white-papers",
  "/legal/privacy-policy",
  "/legal/terms",
  "/legal/cookies",
];

for (const route of publicRoutes) {
  test(`public page renders: ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
  });
}

// The audit found no skip link on the home page. Keyboard users reach it first, on every page.
for (const route of ["/", "/services/managed-it", "/blogs", "/this-page-does-not-exist"]) {
  test(`the skip link is the first stop for the keyboard, and it jumps to the content: ${route}`, async ({ page }) => {
    await page.goto(route);
    await page.keyboard.press("Tab");

    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator("main#main")).toHaveCount(1);
  });
}

test("a guide shows the day it was published and who wrote it", async ({ page }) => {
  const guide = insights[0];
  await page.goto(`/insights/${guide.slug}`);

  await expect(page.locator("time").first()).toHaveAttribute("datetime", guide.publishedAt);
  await expect(page.locator("time").first()).toHaveText(formatPostDate(guide.publishedAt));

  const byline = page.locator("main p", { has: page.locator("time") }).first();
  await expect(byline).toContainText("By Infeara Technologies");
  await expect(byline).toContainText("min read");
  await expect(byline.getByRole("link", { name: "Infeara Technologies" })).toHaveAttribute("href", "/about");
});

test("the home page says where the company is and who it serves, under its heading", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByText("Managed IT services from Chennai for organisations across India")).toBeVisible();
});

test("service header exposes the new AI and application subservice links", async ({ page }) => {
  await page.goto("/");
  const primaryNav = page.locator('nav[aria-label="Primary"]');
  const servicesSummary = primaryNav.locator(":scope > details > summary").filter({ hasText: /^Services$/ });
  const servicesMenu = servicesSummary.locator("xpath=..");
  await servicesSummary.click();

  const aiSummary = servicesMenu.locator("details > summary").filter({ hasText: /^AI Automations/ });
  const aiMenu = aiSummary.locator("xpath=..");
  await aiSummary.click();
  await expect(aiMenu.getByRole("link", { name: "AI ChatBot Development" })).toBeVisible();
  await expect(aiMenu.getByRole("link", { name: "AI Callers Development" })).toBeVisible();
  await expect(aiMenu.getByRole("link", { name: "LLM Development" })).toBeVisible();
  await expect(aiMenu.getByRole("link", { name: "IT Infrastructure AI Automations" })).toBeVisible();

  const appSummary = servicesMenu.locator("details > summary").filter({ hasText: /^Application Development/ });
  const appMenu = appSummary.locator("xpath=..");
  await appSummary.click();
  await expect(appMenu.getByRole("link", { name: "Web Application Development" })).toBeVisible();
  await expect(appMenu.getByRole("link", { name: "Website Development" })).toBeVisible();
  await expect(appMenu.getByRole("link", { name: "Mobile Application Development" })).toBeVisible();
});

test("Technical resources opens a menu of Insights, Blogs, Case Studies and White Papers", async ({ page }) => {
  await page.goto("/");
  const primaryNav = page.locator('nav[aria-label="Primary"]');
  const summary = primaryNav.locator(":scope > details > summary").filter({ hasText: /^Technical resources$/ });
  const menu = summary.locator("xpath=..");
  await summary.click();

  const expected = [
    ["Insights", "/insights"],
    ["Blogs", "/blogs"],
    ["Case Studies", "/case-studies"],
    ["White Papers", "/white-papers"],
  ];
  for (const [name, href] of expected) {
    const link = menu.getByRole("link", { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
  }
  // Exactly those four: no closing "overview" link, because there is no hub page to open.
  await expect(menu.getByRole("link")).toHaveCount(expected.length);

  await menu.getByRole("link", { name: "Blogs", exact: true }).click();
  await expect(page).toHaveURL(/\/blogs$/);
  await expect(page.locator("h1")).toHaveText("Posts on IT, security and software.");
});

test("the other menus keep their closing link", async ({ page }) => {
  await page.goto("/");
  const primaryNav = page.locator('nav[aria-label="Primary"]');
  for (const [label, closing, href] of [
    ["About", "About Infeara", "/about"],
    ["Services", "All services", "/services"],
    ["Industries", "All industries", "/industries"],
  ]) {
    const summary = primaryNav.locator(":scope > details > summary").filter({ hasText: new RegExp(`^${label}$`) });
    await summary.click();
    await expect(summary.locator("xpath=..").getByRole("link", { name: closing, exact: true })).toHaveAttribute("href", href);
  }
});

test("on a phone, the menu lists the Technical resources pages and each one opens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const menuSummary = page.locator("header summary").filter({ hasText: "Open menu" });
  const menu = menuSummary.locator("xpath=..");
  await menuSummary.click();
  await menu.locator("summary").filter({ hasText: /^Technical resources/ }).click();

  for (const name of ["Insights", "Blogs", "Case Studies", "White Papers"]) {
    await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
  }

  await menu.getByRole("link", { name: "White Papers", exact: true }).click();
  await expect(page).toHaveURL(/\/white-papers$/);
  await expect(page.locator("h1")).toHaveText("In-depth papers, published when they are ready.");
});

test("the blog lists its posts, and a post shows its date, services and a way back", async ({ page }) => {
  const [latest, ...others] = listBlogPosts();

  await page.goto("/blogs");
  const readLatest = page.getByRole("link", { name: "Read post" });
  await expect(readLatest).toHaveAttribute("href", `/blogs/${latest.slug}`);
  // The visible words stay short; the accessible name (and the link's anchor text for a search engine) names the post.
  await expect(readLatest).toHaveAccessibleName(`Read post about ${latest.title}`);
  for (const post of others) {
    await expect(page.locator(`main a[href="/blogs/${post.slug}"]`)).toBeVisible();
  }

  await readLatest.click();
  await expect(page).toHaveURL(new RegExp(`/blogs/${latest.slug}$`));
  await expect(page.locator("h1")).toHaveText(latest.title);
  await expect(page.locator("time").first()).toHaveAttribute("datetime", latest.publishedAt);
  await expect(page.locator("time").first()).toHaveText(formatPostDate(latest.publishedAt));
  await expect(page.locator("main a[href^='/services/']").first()).toBeVisible();
  await expect(page.locator('nav[aria-label="Breadcrumb"]').getByRole("link", { name: "Blogs" })).toHaveAttribute("href", "/blogs");
});

const chennaiList = listBlogPosts().find((post) => post.slug === "top-10-managed-it-services-companies-in-chennai");

test("the Chennai managed IT list shows ten companies A to Z, each with an official link that opens safely", async ({ page }) => {
  expect(chennaiList).toBeTruthy();
  await page.goto(`/blogs/${chennaiList!.slug}`);
  await expect(page.locator("h1")).toHaveText("Top 10 Managed IT Services Companies in Chennai");

  // Ten companies, each a sub-heading, in alphabetical order: position is not a rank.
  const names = await page.locator("article h3").allTextContents();
  expect(names).toHaveLength(10);
  expect(names).toEqual([...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), "en")));
  expect(names).toContain("Infeara Technologies");

  // Every company has an official website link: https, a new tab, and noopener.
  const outside = page.locator('article a[href^="https://"]');
  await expect(outside).toHaveCount(10);
  for (const link of await outside.all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(link).toContainText("(opens in a new tab)");
    await expect(link).toHaveCSS("text-decoration-line", "underline");
  }

  // Each company has a description, services, a location and a website, as list items.
  await expect(page.locator("article li", { hasText: "Services:" })).toHaveCount(10);
  await expect(page.locator("article li", { hasText: "Location:" })).toHaveCount(10);
  await expect(page.locator("article li", { hasText: "Official website:" })).toHaveCount(10);

  // The criteria are on the page, and the page says it is not a ranking.
  await expect(page.locator("article")).toContainText("The criteria we used");
  await expect(page.locator("article")).toContainText("not a league table");
  await expect(page.locator("article")).toContainText("alphabetical order, so position means nothing");
});

test("the Infeara enquiry is its own section, apart from the list, with a service link and an enquiry link", async ({ page }) => {
  await page.goto(`/blogs/${chennaiList!.slug}`);

  const cta = page.locator("article section", { has: page.getByRole("heading", { name: "Talk to Infeara about managed IT" }) });
  // The link to the page sits inside a sentence, in the words that say what the page is. No bullet is a bare call to action.
  const service = cta.getByRole("link", { name: "managed IT services" });
  await expect(service).toHaveAttribute("href", "/services/managed-it");
  await expect(cta.locator("p", { has: page.getByRole("link", { name: "managed IT services" }) })).toContainText(
    "Infeara publishes this guide and also provides managed IT.",
  );
  await expect(cta.locator("li")).toHaveCount(0);
  await expect(cta.getByRole("link", { name: "Send an enquiry to Infeara" })).toHaveAttribute("href", "/contact");
  await expect(cta.locator('a[href^="https://"]')).toHaveCount(0);

  // The list section has no enquiry link in it.
  const list = page.locator("article section", { has: page.getByRole("heading", { name: /^Ten managed IT services companies/ }) });
  await expect(list.locator('a[href="/contact"]')).toHaveCount(0);

  await cta.getByRole("link", { name: "Send an enquiry to Infeara" }).click();
  await expect(page).toHaveURL(/\/contact$/);
});

test("the managed IT page sets out scope, delivery from Chennai, industries and support", async ({ page }) => {
  await page.goto("/services/managed-it");
  await expect(page.locator("h1")).toHaveText("Managed IT Services");

  const headings = page.locator("main h2");
  for (const name of [
    "What is covered, and what is not.",
    "Remote first. Onsite when a task needs physical access.",
    "Industries we support.",
    "How support works.",
  ]) {
    await expect(headings.filter({ hasText: name })).toHaveCount(1);
  }

  // Scope: what is managed, what is not, and a link to the steps.
  const scope = page.locator("#scope");
  await expect(scope.getByRole("heading", { name: "Systems we manage" })).toBeVisible();
  await expect(scope.getByRole("heading", { name: "Outside the standard scope" })).toBeVisible();
  await expect(scope).toContainText("Statutory audit, legal or regulatory advice");
  await expect(scope.getByRole("link", { name: "approach page" })).toHaveAttribute("href", "/approach");

  // Delivery: remote first, no office, the hours, and the two outside sources opening safely.
  const delivery = page.locator("#delivery");
  await expect(delivery).toContainText("None. We are a virtual company, so we meet online or at your site.");
  await expect(delivery).toContainText("Monday to Saturday, 09:00–18:00 IST");
  await expect(delivery).toContainText("The city flooded badly in December 2015");
  const sources = delivery.locator('a[href^="https://"]');
  await expect(sources).toHaveCount(2);
  for (const link of await sources.all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(link).toHaveCSS("text-decoration-line", "underline");
  }

  // Industries: pages that exist, and the way to the rest.
  const industries = page.locator("#industries");
  expect(await industries.locator('a[href^="/industries/"]').count()).toBeGreaterThanOrEqual(4);
  await expect(industries.getByRole("link", { name: /All industries/ })).toHaveAttribute("href", "/industries");

  // Support: the four severities, the same ones as on the SLA page, and the way to the full model.
  const support = page.locator("#support");
  for (const level of ["Priority 1", "Priority 2", "Priority 3", "Priority 4"]) {
    await expect(support.getByText(level, { exact: true })).toBeVisible();
  }
  await expect(support).toContainText("They are not published here because they differ by contract.");
  await expect(support.getByRole("link", { name: /Read the full support model/ })).toHaveAttribute("href", "/sla");

  // One invitation after the detail, to the enquiry form.
  await expect(page.getByRole("link", { name: "Ask about an assessment" })).toHaveAttribute("href", "/contact");

  // The reworded question is on the page.
  await expect(page.locator("summary", { hasText: "Do you provide managed IT services in Chennai?" })).toBeVisible();
});

test("the managed IT page says 'managed IT', never 'managed it', and nothing runs off the side of a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/services/managed-it");
  await expect(page.locator("main")).toContainText("Talk to us about managed IT.");
  await expect(page.locator("main")).toContainText("How managed IT is structured at Infeara");
  await expect(page.locator("main")).not.toContainText(/\bmanaged it\b/);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
});

test("a case study links to the managed IT page with the service's name as the link text", async ({ page }) => {
  await page.goto("/case-studies/taking-over-an-undocumented-server-estate");
  await expect(page.locator('main a[href="/services/managed-it"]').first()).toHaveText("Managed IT Services");
  await expect(page.locator("main")).not.toContainText(/\bmanaged it\b/);
});

test("the Chennai list carries Article and BreadcrumbList data with absolute addresses", async ({ page }) => {
  await page.goto(`/blogs/${chennaiList!.slug}`);
  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));

  const article = blocks.find((block) => block["@type"] === "BlogPosting");
  expect(article).toBeTruthy();
  expect(article.headline).toBe("Top 10 Managed IT Services Companies in Chennai");
  expect(article.datePublished).toBe("2026-11-11T00:00:00+05:30");
  expect(article.author.name).toBe("Infeara Technologies");
  expect(article.publisher.name).toBe("Infeara Technologies");
  expect(article.image[0]).toMatch(/^https:\/\/.+\/site\/.+\.(jpg|webp)$/);
  expect(article.mainEntityOfPage["@id"]).toMatch(new RegExp(`^https://[^/]+/blogs/${chennaiList!.slug}$`));

  const crumbs = blocks.find((block) => block["@type"] === "BreadcrumbList");
  expect(crumbs).toBeTruthy();
  expect(crumbs.itemListElement.map((item: { position: number; name: string }) => [item.position, item.name])).toEqual([
    [1, "Home"],
    [2, "Blogs"],
    [3, "Top 10 Managed IT Services Companies in Chennai"],
  ]);
  for (const item of crumbs.itemListElement) expect(item.item).toMatch(/^https:\/\//);
});

test("on a phone the Chennai list does not scroll sideways, and its links can still be tapped", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/blogs/${chennaiList!.slug}`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const first = page.locator('article a[href^="https://"]').first();
  await first.scrollIntoViewIfNeeded();
  const box = await first.boundingBox();
  expect(box && box.height).toBeGreaterThanOrEqual(16);
});

test("on the narrowest phone the header shows the logo and the menu, and no page scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/white-papers", "/contact", "/about"]) {
    await page.goto(path);
    // The header's "Talk to an expert" belongs to wider screens (the open menu carries it): it used to show on a phone,
    // wrap onto two lines and push the page 8 px wider than the screen.
    const state = await page.evaluate(() => {
      const header = document.querySelector("header")!;
      const shown = [...header.querySelectorAll("a")].filter(
        (a) => /talk to an expert/i.test(a.textContent ?? "") && !a.closest("details") && getComputedStyle(a).display !== "none" && a.getBoundingClientRect().width > 0,
      );
      return { sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth, ctaShown: shown.length };
    });
    expect(state.sideways, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    expect(state.ctaShown, `${path} shows the header button on a phone`).toBe(0);
  }
  await page.goto("/");
  await page.locator("header summary", { hasText: "Open menu" }).click();
  await expect(page.locator("header details[open] a.btn-primary", { hasText: "Talk to an expert" })).toBeVisible();
});

test("an address under /blogs that is not a post is a 404", async ({ page }) => {
  const response = await page.goto("/blogs/this-post-does-not-exist");
  expect(response?.status()).toBe(404);
});

test("with no role published, the careers list says so and an address under it that is not a role is a 404", async ({ page }) => {
  // These run with no database, so no role exists: the site must not invent one.
  await page.goto("/careers/opportunities");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("No open roles today");
  await expect(page.getByRole("link", { name: "View role" })).toHaveCount(0);
  const response = await page.goto("/careers/opportunities/this-role-does-not-exist");
  expect(response?.status()).toBe(404);
});

test("the white papers page says plainly that none are published, and offers somewhere to read", async ({ page }) => {
  await page.goto("/white-papers");
  await expect(page.locator("main")).toContainText("We have not published any white papers yet");
  // Nothing is published, so there is no paper for a picture to belong to (a banner used to be shown regardless).
  await expect(page.locator("main img")).toHaveCount(0);
  for (const href of ["/insights", "/blogs", "/case-studies"]) {
    await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
  }
});

test("contact form validates required fields and offers all new service interests", async ({ page }) => {
  await page.goto("/contact");
  const consentDialog = page.getByRole("dialog", { name: "Analytics cookies are optional" });
  if (await consentDialog.isVisible()) await consentDialog.getByRole("button", { name: "Essential only" }).click();

  const form = page.locator("form").filter({ has: page.getByLabel("What are you running, and what needs to change?") });
  const submittedRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/contact") && request.method() === "POST") submittedRequests.push(request.url());
  });

  await form.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("Please enter your name.")).toBeVisible();
  await expect(page.getByText("Please enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Please add a little more detail (at least 20 characters)." )).toBeVisible();
  await expect(page.getByText("Please confirm you understand how your details are used.")).toBeVisible();
  expect(submittedRequests).toHaveLength(0);

  const interest = form.getByLabel("What is this about?");
  for (const label of [
    "AI ChatBot Development",
    "AI Callers Development",
    "LLM Development",
    "IT Infrastructure AI Automations",
    "Web Application Development",
    "Website Development",
    "Mobile Application Development",
  ]) {
    await interest.selectOption({ label });
    await expect(interest).toHaveValue(label);
  }
});

test("cookie consent choice is stored and can be changed", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Analytics cookies are optional" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Essential only" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("infeara-consent"))).toBe("essential");

  await page.goto("/legal/cookies");
  await page.getByRole("button", { name: "Change my choice" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Allow analytics" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("infeara-consent"))).toBe("granted");
});

test("public contact surfaces use forms, not a published company email", async ({ page }) => {
  for (const route of ["/", "/contact", "/about", "/sla", "/careers", "/careers/opportunities", "/legal/privacy-policy", "/legal/cookies"]) {
    await page.goto(route);
    await expect(page.locator("body")).not.toContainText("contact@infeara.com");
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  }
});

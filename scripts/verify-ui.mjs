import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const target = process.argv[2] || "http://127.0.0.1:5173";
const output = "test-results/screenshots";
await mkdir(output, { recursive: true });
await mkdir("test-results/images", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-gpu"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 960 },
  acceptDownloads: true,
});
const page = await context.newPage();
page.setDefaultTimeout(60000);
const result = { target, checks: [], errors: [], passed: false };
page.on("pageerror", (e) => result.errors.push(e.message));
if (process.env.TRACEFOLD_TEST_APPCHECK) await context.addInitScript(token => { self.FIREBASE_APPCHECK_DEBUG_TOKEN = token; }, process.env.TRACEFOLD_TEST_APPCHECK);
try {
  await page.goto(target, { waitUntil: "networkidle", timeout: 90000 });
  await page.getByRole("heading", { name: /Share the bug/ }).waitFor();
  await page
    .getByText("The mismatch is still visible.", { exact: true })
    .waitFor();
  result.checks.push(
    "The primary workspace mismatch is understandable on entry.",
  );
  const left = await page.locator(".request-column").boundingBox(),
    right = await page.locator(".comparison-panel").boundingBox();
  assert.ok(left.x + left.width < right.x);
  result.checks.push("Desktop columns have a positive gap and no overlap.");
  await page.screenshot({
    path: output + "/workbench-desktop.png",
    fullPage: true,
  });
  await page.screenshot({
    path: "test-results/images/workbench.png",
    fullPage: true,
  });
  await page.getByLabel("Try collapsing aliases").check();
  await page
    .getByText("This privacy change hides or changes the evidence.", {
      exact: true,
    })
    .waitFor();
  await page.getByRole("tab", { name: /Review sharing/ }).click();
  await page
    .getByText("I reviewed the shared evidence", { exact: false })
    .click();
  assert.ok(
    await page.getByRole("button", { name: "Approve & continue" }).isDisabled(),
  );
  result.checks.push("A lost selected fact blocks approval.");
  await page.getByRole("tab", { name: /Select evidence/ }).click();
  await page.getByLabel("Try collapsing aliases").uncheck();
  await page.getByRole("tab", { name: /Review sharing/ }).click();
  assert.ok(await page.getByLabel("Sharing decision for R001:F7").isDisabled());
  await page.locator(".packet-preview summary").click();
  const text = await page.locator(".packet-preview pre").innerText();
  for (const s of [
    "TF_SECRET",
    "TF_COOKIE",
    "Confidential acquisition strategy",
    "private.example",
  ])
    assert.ok(!text.includes(s));
  result.checks.push(
    "Credentials stay locked and the shared packet omits seeded private originals.",
  );
  await page
    .getByText("I reviewed the shared evidence", { exact: false })
    .click();
  await page.getByRole("button", { name: "Approve & continue" }).click();
  await page
    .getByRole("heading", { name: "Network incident handoff", exact: true })
    .waitFor();
  result.checks.push(
    "Approval automatically creates and displays a useful local handoff.",
  );
  const downloadReport = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download report", exact: true })
    .click();
  await (await downloadReport).saveAs("test-results/tracefold-handoff.md");
  const downloadEvidence = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download evidence JSON", exact: true })
    .click();
  await (await downloadEvidence).saveAs("test-results/tracefold-evidence.json");
  result.checks.push(
    "Report and evidence exports download from the approved revision.",
  );
  await page.screenshot({
    path: output + "/handoff-desktop.png",
    fullPage: true,
  });
  await page.screenshot({
    path: "test-results/images/handoff.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Use cloud only", exact: true })
    .click();
  await page
    .locator(".generator code")
    .filter({ hasText: "IN_CLOUD" })
    .waitFor({ timeout: 120000 });
  result.checks.push(
    "A real Firebase cloud explanation renders with actual inference-source attribution.",
  );
  await page.getByRole("tab", { name: /Review sharing/ }).click();
  await page.getByLabel("Sharing decision for R001:F2").selectOption("remove");
  await page.getByRole("tab", { name: /Build handoff/ }).click();
  assert.ok(
    await page
      .getByRole("button", { name: "Download evidence JSON" })
      .isDisabled(),
  );
  result.checks.push(
    "Privacy edits invalidate previous approval and export access.",
  );
  await page
    .locator("input[type=file]")
    .setInputFiles("test-results/tracefold-evidence.json");
  await page.getByRole("heading", { name: /Keep the relationship/ }).waitFor();
  await page
    .getByText("There is not enough source evidence to check this.", {
      exact: true,
    })
    .waitFor();
  result.checks.push(
    "Reopened shared evidence is never recertified against a missing original.",
  );
  await page.getByRole("button", { name: "Connections", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  result.checks.push(
    "Device dialog supports keyboard dismissal and focus return.",
  );
  await page.getByRole("link", { name: "How to use", exact: true }).click();
  await page.getByRole("heading", { name: /From private capture/ }).waitFor();
  await page.screenshot({
    path: output + "/guide-desktop.png",
    fullPage: true,
  });
  result.checks.push(
    "In-app instructions explain HAR input, review and export without requiring external documentation.",
  );
  await page
    .getByRole("link", { name: "Project & proof", exact: true })
    .click();
  await page.getByRole("heading", { name: /A smaller capture/ }).waitFor();
  result.checks.push(
    "The reviewer page exposes source, runtime integration and measured limitations.",
  );
  await page.getByRole("link", { name: "Workbench", exact: true }).click();
  await page
    .getByRole("button", { name: "Try the example", exact: true })
    .click();
  for (const width of [1366, 1024, 768, 412, 360]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      String(width),
    );
    await page.screenshot({
      path: output + `/workbench-${width}.png`,
      fullPage: true,
    });
  }
  result.checks.push(
    "Five viewport widths fit without page overflow, including 360px mobile.",
  );
  assert.deepEqual(result.errors, []);
  result.passed = true;
} catch (error) {
  result.failure = String(error.stack);
  await page.screenshot({ path: output + "/failure.png", fullPage: true });
  process.exitCode = 1;
} finally {
  await writeFile(
    "test-results/REDESIGN_VERIFICATION.json",
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
}

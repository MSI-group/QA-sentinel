import { chromium, type Browser, type Page } from "playwright";
import path from "node:path";
import fs from "node:fs";
import type { QASentinelConfig, PageConfig, ViewportConfig } from "./config.js";

export interface ScreenshotResult {
  page: PageConfig;
  viewport: ViewportConfig;
  filePath: string;
}

export async function captureScreenshots(
  config: QASentinelConfig
): Promise<ScreenshotResult[]> {
  const outDir = path.resolve(config.screenshot.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  const results: ScreenshotResult[] = [];

  try {
    for (const pageConfig of config.pages) {
      for (const viewport of config.screenshot.viewports) {
        const result = await captureOne(
          browser,
          config.baseUrl,
          pageConfig,
          viewport,
          outDir,
          config.screenshot.fullPage
        );
        results.push(result);
      }
    }
  } finally {
    await browser.close();
  }

  return results;
}

async function captureOne(
  browser: Browser,
  baseUrl: string,
  pageConfig: PageConfig,
  viewport: ViewportConfig,
  outDir: string,
  fullPage: boolean
): Promise<ScreenshotResult> {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();

  const url = new URL(pageConfig.path, baseUrl).toString();
  await page.goto(url, { waitUntil: "networkidle" });

  if (pageConfig.actions) {
    await executeActions(page, pageConfig.actions);
  }

  const safeName = pageConfig.name.replace(/[^a-zA-Z0-9-_]/g, "_");
  const fileName = `${safeName}_${viewport.width}x${viewport.height}.png`;
  const filePath = path.join(outDir, fileName);

  await page.screenshot({ path: filePath, fullPage });
  await context.close();

  return { page: pageConfig, viewport, filePath };
}

async function executeActions(
  page: Page,
  actions: NonNullable<PageConfig["actions"]>
): Promise<void> {
  for (const action of actions) {
    switch (action.type) {
      case "click":
        if (action.selector) await page.click(action.selector);
        break;
      case "fill":
        if (action.selector && action.value)
          await page.fill(action.selector, action.value);
        break;
      case "wait":
        await page.waitForTimeout(action.timeout ?? 1000);
        break;
      case "scroll":
        await page.evaluate(
          "window.scrollTo(0, document.body.scrollHeight)"
        );
        break;
    }
  }
}

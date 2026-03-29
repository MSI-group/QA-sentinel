import { describe, it, expect } from "vitest";
import { QASentinelConfigSchema } from "./config.js";

describe("QASentinelConfigSchema", () => {
  it("should parse a valid minimal config", () => {
    const config = QASentinelConfigSchema.parse({
      baseUrl: "http://localhost:3000",
      pages: [{ path: "/", name: "Home" }],
    });

    expect(config.baseUrl).toBe("http://localhost:3000");
    expect(config.pages).toHaveLength(1);
    expect(config.ai.model).toBe("claude-sonnet-4-6");
    expect(config.screenshot.viewports).toHaveLength(2);
    expect(config.screenshot.fullPage).toBe(true);
    expect(config.reporter.format).toBe("markdown");
  });

  it("should parse a full config with all options", () => {
    const config = QASentinelConfigSchema.parse({
      baseUrl: "https://example.com",
      pages: [
        {
          path: "/",
          name: "Home",
          actions: [
            { type: "click", selector: "#btn" },
            { type: "wait", timeout: 2000 },
          ],
        },
        { path: "/about", name: "About" },
      ],
      ai: {
        model: "claude-sonnet-4-6",
        guidelines: ["Color consistency", "Accessibility"],
        customPrompt: "Focus on mobile usability",
      },
      screenshot: {
        viewports: [{ width: 1920, height: 1080 }],
        fullPage: false,
        outDir: "./custom-screenshots",
      },
      reporter: {
        format: "html",
        outDir: "./custom-reports",
      },
    });

    expect(config.pages).toHaveLength(2);
    expect(config.pages[0].actions).toHaveLength(2);
    expect(config.ai.guidelines).toHaveLength(2);
    expect(config.screenshot.viewports).toHaveLength(1);
    expect(config.screenshot.fullPage).toBe(false);
    expect(config.reporter.format).toBe("html");
  });

  it("should reject config without baseUrl", () => {
    expect(() =>
      QASentinelConfigSchema.parse({
        pages: [{ path: "/", name: "Home" }],
      })
    ).toThrow();
  });

  it("should reject config with invalid baseUrl", () => {
    expect(() =>
      QASentinelConfigSchema.parse({
        baseUrl: "not-a-url",
        pages: [{ path: "/", name: "Home" }],
      })
    ).toThrow();
  });

  it("should reject config with empty pages", () => {
    expect(() =>
      QASentinelConfigSchema.parse({
        baseUrl: "http://localhost:3000",
        pages: [],
      })
    ).toThrow();
  });

  it("should reject invalid action type", () => {
    expect(() =>
      QASentinelConfigSchema.parse({
        baseUrl: "http://localhost:3000",
        pages: [
          {
            path: "/",
            name: "Home",
            actions: [{ type: "invalid" }],
          },
        ],
      })
    ).toThrow();
  });

  it("should reject invalid viewport dimensions", () => {
    expect(() =>
      QASentinelConfigSchema.parse({
        baseUrl: "http://localhost:3000",
        pages: [{ path: "/", name: "Home" }],
        screenshot: {
          viewports: [{ width: -1, height: 720 }],
        },
      })
    ).toThrow();
  });
});

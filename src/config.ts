import { z } from "zod";

const ViewportSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const PageSchema = z.object({
  path: z.string(),
  name: z.string(),
  actions: z
    .array(
      z.object({
        type: z.enum(["click", "fill", "wait", "scroll"]),
        selector: z.string().optional(),
        value: z.string().optional(),
        timeout: z.number().optional(),
      })
    )
    .optional(),
});

const AIConfigSchema = z.object({
  model: z.string().default("claude-sonnet-4-6"),
  apiKey: z.string().optional(),
  guidelines: z.array(z.string()).default([]),
  customPrompt: z.string().optional(),
});

const ScreenshotConfigSchema = z.object({
  viewports: z
    .array(ViewportSchema)
    .default([
      { width: 1280, height: 720 },
      { width: 375, height: 812 },
    ]),
  fullPage: z.boolean().default(true),
  outDir: z.string().default("./screenshots"),
});

const E2EConfigSchema = z.object({
  flows: z.string().default("./flows/**/*.ts"),
});

const ReporterConfigSchema = z.object({
  format: z.enum(["markdown", "html", "json"]).default("markdown"),
  outDir: z.string().default("./reports"),
});

export const QASentinelConfigSchema = z.object({
  baseUrl: z.string().url(),
  pages: z.array(PageSchema).min(1),
  ai: AIConfigSchema.optional().transform((v) => AIConfigSchema.parse(v ?? {})),
  screenshot: ScreenshotConfigSchema.optional().transform((v) =>
    ScreenshotConfigSchema.parse(v ?? {})
  ),
  e2e: E2EConfigSchema.optional().transform((v) =>
    E2EConfigSchema.parse(v ?? {})
  ),
  reporter: ReporterConfigSchema.optional().transform((v) =>
    ReporterConfigSchema.parse(v ?? {})
  ),
});

export type QASentinelConfig = z.infer<typeof QASentinelConfigSchema>;
export type PageConfig = z.infer<typeof PageSchema>;
export type ViewportConfig = z.infer<typeof ViewportSchema>;
export type AIConfig = z.infer<typeof AIConfigSchema>;

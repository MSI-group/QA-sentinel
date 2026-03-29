import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import type { AIConfig } from "./config.js";
import type { ScreenshotResult } from "./screenshot.js";

export interface ReviewResult {
  page: string;
  viewport: string;
  score: number;
  summary: string;
  issues: ReviewIssue[];
  strengths: string[];
}

export interface ReviewIssue {
  severity: "critical" | "warning" | "info";
  category: string;
  description: string;
  suggestion: string;
}

export async function reviewScreenshots(
  screenshots: ScreenshotResult[],
  aiConfig: AIConfig
): Promise<ReviewResult[]> {
  const apiKey = aiConfig.apiKey ?? process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is required. Set it via environment variable or in config.ai.apiKey."
    );
  }

  const client = new Anthropic({ apiKey });
  const results: ReviewResult[] = [];

  for (const screenshot of screenshots) {
    const result = await reviewOne(client, screenshot, aiConfig);
    results.push(result);
  }

  return results;
}

async function reviewOne(
  client: Anthropic,
  screenshot: ScreenshotResult,
  aiConfig: AIConfig
): Promise<ReviewResult> {
  const imageData = fs.readFileSync(screenshot.filePath);
  const base64 = imageData.toString("base64");

  const guidelinesText =
    aiConfig.guidelines.length > 0
      ? `\n\nDesign Guidelines to check:\n${aiConfig.guidelines.map((g) => `- ${g}`).join("\n")}`
      : "";

  const customPromptText = aiConfig.customPrompt
    ? `\n\nAdditional instructions:\n${aiConfig.customPrompt}`
    : "";

  const systemPrompt = `You are a UI/UX design reviewer. Analyze the provided screenshot and evaluate its design quality.

Evaluate the following aspects:
1. Visual consistency (colors, typography, spacing)
2. Layout and alignment
3. Responsiveness appropriateness for the viewport size
4. Accessibility concerns (contrast, text size, touch targets)
5. Overall user experience${guidelinesText}${customPromptText}

Respond in JSON format:
{
  "score": <1-100>,
  "summary": "<brief overall assessment>",
  "issues": [
    {
      "severity": "critical|warning|info",
      "category": "<aspect category>",
      "description": "<what's wrong>",
      "suggestion": "<how to fix>"
    }
  ],
  "strengths": ["<positive aspects>"]
}`;

  const response = await client.messages.create({
    model: aiConfig.model,
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: "image/png", data: base64 },
          },
          {
            type: "text",
            text: "Review this UI screenshot and provide your assessment in the specified JSON format.",
          },
        ],
      },
    ],
    system: systemPrompt,
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  // Extract JSON from response (handle markdown code blocks)
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) ?? [
    null,
    text,
  ];
  const parsed = JSON.parse(jsonMatch[1]!.trim());

  return {
    page: screenshot.page.name,
    viewport: `${screenshot.viewport.width}x${screenshot.viewport.height}`,
    score: parsed.score,
    summary: parsed.summary,
    issues: parsed.issues ?? [],
    strengths: parsed.strengths ?? [],
  };
}

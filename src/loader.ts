import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { QASentinelConfigSchema, type QASentinelConfig } from "./config.js";

const CONFIG_FILES = [
  "qa-sentinel.config.ts",
  "qa-sentinel.config.js",
  "qa-sentinel.config.mjs",
];

export async function loadConfig(
  configPath?: string
): Promise<QASentinelConfig> {
  const resolvedPath = configPath
    ? path.resolve(configPath)
    : findConfigFile();

  if (!resolvedPath) {
    throw new Error(
      `Config file not found. Run 'qa-sentinel init' to create one, or specify --config <path>.`
    );
  }

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Config file not found: ${resolvedPath}`);
  }

  const ext = path.extname(resolvedPath);
  let raw: Record<string, unknown>;

  if (ext === ".ts") {
    // Use tsx to import TypeScript config
    const fileUrl = pathToFileURL(resolvedPath).href;
    const mod = await import(fileUrl);
    raw = mod.default ?? mod;
  } else {
    const fileUrl = pathToFileURL(resolvedPath).href;
    const mod = await import(fileUrl);
    raw = mod.default ?? mod;
  }

  return QASentinelConfigSchema.parse(raw);
}

function findConfigFile(): string | undefined {
  const cwd = process.cwd();
  for (const file of CONFIG_FILES) {
    const fullPath = path.join(cwd, file);
    if (fs.existsSync(fullPath)) {
      return fullPath;
    }
  }
  return undefined;
}

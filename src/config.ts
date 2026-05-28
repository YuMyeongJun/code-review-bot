import type { AiProvider } from "./types.js";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parseRepo(repo: string): { owner: string; repo: string } {
  const [owner, name] = repo.split("/");
  if (!owner || !name) {
    throw new Error(`Invalid REPO format: "${repo}". Expected "owner/repo".`);
  }
  return { owner, repo: name };
}

export const config = {
  githubToken: requireEnv("GITHUB_TOKEN"),
  ...parseRepo(requireEnv("REPO")),
  pullNumber: Number.parseInt(requireEnv("PR_NUMBER"), 10),
  aiProvider: (process.env.AI_PROVIDER?.trim() || "openai") as AiProvider,
  openaiApiKey: process.env.OPENAI_API_KEY?.trim(),
  openaiModel: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
  geminiApiKey: process.env.GEMINI_API_KEY?.trim(),
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash",
  maxDiffChars: Number.parseInt(process.env.MAX_DIFF_CHARS || "80000", 10),
  commentMarker: "<!-- code-review-bot -->",
};

export function validateConfig(): void {
  if (!Number.isFinite(config.pullNumber) || config.pullNumber <= 0) {
    throw new Error(`Invalid PR_NUMBER: ${process.env.PR_NUMBER}`);
  }

  if (config.aiProvider === "openai" && !config.openaiApiKey) {
    throw new Error("OPENAI_API_KEY is required when AI_PROVIDER=openai");
  }

  if (config.aiProvider === "gemini" && !config.geminiApiKey) {
    throw new Error("GEMINI_API_KEY is required when AI_PROVIDER=gemini");
  }

  if (config.aiProvider !== "openai" && config.aiProvider !== "gemini") {
    throw new Error(`Unsupported AI_PROVIDER: ${config.aiProvider}`);
  }
}

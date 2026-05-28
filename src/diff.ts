import { config } from "./config.js";
import type { PullRequestFile } from "./types.js";

const SKIPPED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".svg",
  ".ico",
  ".pdf",
  ".zip",
  ".tar",
  ".gz",
  ".mp4",
  ".mp3",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".lock",
]);

export interface DiffSummary {
  changedFiles: string[];
  promptText: string;
  truncated: boolean;
}

function shouldSkipFile(filename: string): boolean {
  const lower = filename.toLowerCase();
  const dotIndex = lower.lastIndexOf(".");
  if (dotIndex === -1) {
    return false;
  }
  return SKIPPED_EXTENSIONS.has(lower.slice(dotIndex));
}

function formatFileSection(file: PullRequestFile): string {
  const header = [
    `### ${file.filename}`,
    `- status: ${file.status}`,
    `- changes: +${file.additions} / -${file.deletions}`,
  ].join("\n");

  if (!file.patch) {
    return `${header}\n\n(no textual diff available)`;
  }

  return `${header}\n\n\`\`\`diff\n${file.patch}\n\`\`\``;
}

export function buildDiffSummary(files: PullRequestFile[]): DiffSummary {
  const reviewableFiles = files.filter((file) => !shouldSkipFile(file.filename));
  const skippedCount = files.length - reviewableFiles.length;

  const sections: string[] = [];
  let totalChars = 0;
  let truncated = false;

  for (const file of reviewableFiles) {
    const section = formatFileSection(file);
    if (totalChars + section.length > config.maxDiffChars) {
      truncated = true;
      break;
    }
    sections.push(section);
    totalChars += section.length;
  }

  const changedFiles = reviewableFiles.map((file) => file.filename);
  const intro = [
    `Changed files (${changedFiles.length} reviewable / ${files.length} total):`,
    changedFiles.length > 0 ? changedFiles.map((name) => `- ${name}`).join("\n") : "- (none)",
    skippedCount > 0 ? `\nSkipped ${skippedCount} binary or unsupported file(s).` : "",
    truncated
      ? `\nDiff was truncated to stay within ${config.maxDiffChars} characters.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    changedFiles,
    promptText: `${intro}\n\n${sections.join("\n\n")}`.trim(),
    truncated,
  };
}

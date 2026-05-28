import OpenAI from "openai";

import { config } from "./config.js";
import type { ReviewContext } from "./types.js";
import type { DiffSummary } from "./diff.js";

const SYSTEM_PROMPT = `You are a senior software engineer performing a pull request code review.

Analyze the provided diff and write actionable feedback in Korean.

Your review must include these sections:
1. 요약
2. 버그 가능성
3. 코드 가독성
4. 개선 제안

Rules:
- Focus on changed lines only.
- Be specific: mention file names and what to change.
- Prioritize correctness and maintainability over style nitpicks.
- If the diff is empty or insufficient, say what additional context is needed.
- Use Markdown headings and bullet lists.
- Do not invent issues that are not supported by the diff.`;

function buildUserPrompt(context: ReviewContext, diff: DiffSummary): string {
  return [
    `PR #${context.pullNumber}: ${context.title}`,
    context.body ? `\nPR description:\n${context.body}` : "",
    `\nDiff summary:\n${diff.promptText}`,
  ]
    .filter(Boolean)
    .join("\n");
}

async function reviewWithOpenAI(prompt: string): Promise<string> {
  const client = new OpenAI({ apiKey: config.openaiApiKey });

  const response = await client.chat.completions.create({
    model: config.openaiModel,
    temperature: 0.2,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
  });

  const content = response.choices[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("OpenAI returned an empty review response.");
  }
  return content;
}

async function reviewWithGemini(prompt: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!content) {
    throw new Error("Gemini returned an empty review response.");
  }
  return content;
}

export async function generateReview(
  context: ReviewContext,
  diff: DiffSummary,
): Promise<string> {
  const prompt = buildUserPrompt(context, diff);

  if (config.aiProvider === "gemini") {
    return reviewWithGemini(prompt);
  }

  return reviewWithOpenAI(prompt);
}

export function formatReviewComment(
  review: string,
  diff: DiffSummary,
  provider: string,
): string {
  const header = [
    "## AI Code Review",
    "",
    `- Provider: \`${provider}\``,
    `- Reviewed files: ${diff.changedFiles.length}`,
    diff.truncated ? "- Note: diff was truncated before analysis." : "",
    "",
  ]
    .filter(Boolean)
    .join("\n");

  return `${header}${review}`;
}

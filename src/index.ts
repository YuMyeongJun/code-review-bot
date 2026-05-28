import { validateConfig, config } from "./config.js";
import { buildDiffSummary } from "./diff.js";
import { createOctokit, fetchReviewContext, upsertReviewComment } from "./github.js";
import { formatReviewComment, generateReview } from "./ai-review.js";

async function main(): Promise<void> {
  validateConfig();

  const octokit = createOctokit();
  const context = await fetchReviewContext(octokit);
  const diff = buildDiffSummary(context.files);

  if (diff.changedFiles.length === 0) {
    await upsertReviewComment(
      octokit,
      "## AI Code Review\n\n리뷰할 텍스트 diff가 없습니다. (바이너리 파일만 변경되었거나 diff가 제공되지 않았습니다.)",
    );
    return;
  }

  console.log(`Analyzing ${diff.changedFiles.length} file(s) with ${config.aiProvider}...`);
  const review = await generateReview(context, diff);
  const comment = formatReviewComment(review, diff, config.aiProvider);

  await upsertReviewComment(octokit, comment);
  console.log("Review comment posted successfully.");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Code review bot failed: ${message}`);
  process.exit(1);
});

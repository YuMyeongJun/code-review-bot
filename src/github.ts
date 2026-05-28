import { Octokit } from "@octokit/rest";

import { config } from "./config.js";
import type { PullRequestFile, ReviewContext } from "./types.js";

export function createOctokit(): Octokit {
  return new Octokit({ auth: config.githubToken });
}

export async function fetchReviewContext(octokit: Octokit): Promise<ReviewContext> {
  const { owner, repo, pullNumber } = config;

  const [{ data: pullRequest }, { data: files }] = await Promise.all([
    octokit.pulls.get({ owner, repo, pull_number: pullNumber }),
    octokit.pulls.listFiles({
      owner,
      repo,
      pull_number: pullNumber,
      per_page: 100,
    }),
  ]);

  return {
    owner,
    repo,
    pullNumber,
    title: pullRequest.title,
    body: pullRequest.body,
    files: files as PullRequestFile[],
  };
}

export async function upsertReviewComment(
  octokit: Octokit,
  body: string,
): Promise<void> {
  const { owner, repo, pullNumber, commentMarker } = config;
  const fullBody = `${commentMarker}\n${body}`;

  const { data: comments } = await octokit.issues.listComments({
    owner,
    repo,
    issue_number: pullNumber,
    per_page: 100,
  });

  const existing = comments.find((comment) =>
    comment.body?.includes(commentMarker),
  );

  if (existing) {
    await octokit.issues.updateComment({
      owner,
      repo,
      comment_id: existing.id,
      body: fullBody,
    });
    console.log(`Updated existing review comment (#${existing.id}).`);
    return;
  }

  await octokit.issues.createComment({
    owner,
    repo,
    issue_number: pullNumber,
    body: fullBody,
  });
  console.log("Created new review comment.");
}

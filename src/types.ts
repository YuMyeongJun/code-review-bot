export type AiProvider = "openai" | "gemini";

export interface PullRequestFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch?: string;
}

export interface ReviewContext {
  owner: string;
  repo: string;
  pullNumber: number;
  title: string;
  body: string | null;
  files: PullRequestFile[];
}

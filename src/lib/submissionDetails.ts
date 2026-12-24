// Shape of Submission.details, written by the judge worker and read by the UI.
// Hidden tests only ever carry a verdict and a time, never their input or output.

export interface TestResult {
  n: number;
  hidden: boolean;
  verdict: string;
  timeMs: number;
  input?: string;
  expected?: string;
  output?: string;
  stderr?: string;
}

export interface SubmissionDetails {
  compileError?: string;
  total: number;
  tests: TestResult[];
}

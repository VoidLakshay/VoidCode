export interface ProblemSeed {
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  /** What to do, in our own words. The input and output format go below, not in here. */
  statement: string;
  input: string;
  output: string;
  constraints: string;
  /** Public tests as [input, expected output]. The output is checked against solve(). */
  examples: [string, string][];
  /** Hidden tests: only the input. The expected output always comes from solve(). */
  hidden: string[];
  /** Reference solution: gets the whole stdin, returns the whole stdout. */
  solve: (input: string) => string;
}

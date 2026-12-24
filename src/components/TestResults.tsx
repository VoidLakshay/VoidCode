import { VERDICT_LABEL } from "@/components/badges";
import type { SubmissionDetails } from "@/lib/submissionDetails";

// Per-test results, like LeetCode's case tabs: a row per test, and for a failing
// public test the input, expected output and what the program printed.
export default function TestResults({ details }: { details: SubmissionDetails }) {
  if (details.compileError) {
    return (
      <div className="mt-3">
        <p className="mb-1 text-xs font-medium text-slate-400">Compiler output</p>
        <pre className="scroll-thin max-h-48 overflow-auto rounded-lg bg-slate-950/70 p-3 font-mono text-xs text-rose-300">
          {details.compileError}
        </pre>
      </div>
    );
  }

  if (details.tests.length === 0) {
    return null;
  }

  const failed = details.tests.find((t) => t.verdict !== "ACCEPTED");
  const passed = details.tests.filter((t) => t.verdict === "ACCEPTED").length;
  const notRun = details.total - details.tests.length;

  return (
    <div className="mt-3 space-y-3">
      <p className="text-xs text-slate-400">
        {passed} / {details.total} tests passed
        {notRun > 0 && <span className="text-slate-500"> (stopped at the first failure)</span>}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {details.tests.map((test) => {
          const ok = test.verdict === "ACCEPTED";
          return (
            <span
              key={test.n}
              title={`${test.hidden ? "Hidden test" : "Example"} ${test.n}: ${VERDICT_LABEL[test.verdict] ?? test.verdict}`}
              className={`rounded-md px-2 py-1 font-mono text-xs ring-1 ring-inset ${
                ok
                  ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
                  : "bg-rose-500/10 text-rose-300 ring-rose-500/30"
              }`}
            >
              {test.hidden ? "Hidden" : "Example"} {test.n} {ok ? "passed" : "failed"} -{" "}
              {test.timeMs} ms
            </span>
          );
        })}
      </div>

      {failed && failed.hidden && (
        <p className="text-xs text-slate-500">
          Test {failed.n} is hidden, so its input is not shown. Check the edge cases in the
          constraints.
        </p>
      )}

      {failed && !failed.hidden && failed.input !== undefined && (
        <div className="space-y-2 font-mono text-xs">
          <Block label="Input" text={failed.input} />
          <Block label="Expected" text={failed.expected ?? ""} />
          <Block label="Your output" text={failed.output ?? ""} tone="bad" />
          {failed.stderr && <Block label="Error output" text={failed.stderr} tone="bad" />}
        </div>
      )}
    </div>
  );
}

function Block({ label, text, tone }: { label: string; text: string; tone?: "bad" }) {
  return (
    <div>
      <p className="mb-0.5 font-sans text-slate-500">{label}</p>
      <pre
        className={`scroll-thin max-h-32 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950/70 p-2 ${
          tone === "bad" ? "text-rose-300" : "text-slate-200"
        }`}
      >
        {text.trim() === "" ? "(empty)" : text}
      </pre>
    </div>
  );
}

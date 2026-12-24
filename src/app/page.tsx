import Link from "next/link";

const FEATURES = [
  {
    title: "Ducky, the mentor",
    body: "Stuck? Ask, or just wait. Ducky reads your code, highlights the suspicious line and gives hints. It never hands you the full solution.",
  },
  {
    title: "4 languages",
    body: "Python, Java, C++ and JavaScript. Read from stdin, print to stdout, like a real contest.",
  },
  {
    title: "Sandboxed judge",
    body: "Every run happens in its own Docker container: no network, memory and time limits, compiled once and run against every test.",
  },
  {
    title: "Talk to it",
    body: "Use the mic to ask a question and let Ducky answer out loud while you keep your hands on the keyboard.",
  },
];

const STEPS = [
  { n: "1", title: "Pick a problem", body: "Start with an easy one and work up." },
  {
    n: "2",
    title: "Write and run",
    body: "Monaco editor, all test cases on submit, verdict in seconds.",
  },
  { n: "3", title: "Get unstuck", body: "Ask Ducky for a nudge instead of looking up the answer." },
];

export default function Home() {
  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-800">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(16,185,129,0.15),transparent)]" />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-20 lg:grid-cols-2 lg:py-28">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              Practice with an AI mentor
            </p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Solve problems.
              <br />
              <span className="text-emerald-400">Get hints, not answers.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-slate-400">
              VoidCode is a coding practice platform with a mentor that watches your code, nudges
              you when you stall, and helps you reach the solution on your own.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/problems" className="btn-primary px-5 py-2.5">
                Start solving
              </Link>
              <Link href="/register" className="btn-ghost px-5 py-2.5">
                Create account
              </Link>
            </div>
          </div>

          {/* Decorative preview of the workspace */}
          <div className="card overflow-hidden shadow-2xl shadow-emerald-950/30" aria-hidden>
            <div className="flex items-center gap-1.5 border-b border-slate-700/60 px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
              <span className="ml-2 font-mono text-xs text-slate-500">two_sum.py</span>
            </div>
            <pre className="overflow-hidden px-4 py-3 font-mono text-[13px] leading-6 text-slate-300">
              <span className="text-slate-500">1</span> n = int(input())
              {"\n"}
              <span className="text-slate-500">2</span> nums = list(map(int, input().split()))
              {"\n"}
              <span className="text-slate-500">3</span> target = int(input())
              {"\n"}
              <span className="bg-amber-400/20 text-slate-300">
                <span className="text-slate-500">4</span> for i in range(n):
              </span>
              {"\n"}
              <span className="text-slate-500">5</span>{" "}
              <span className="italic text-emerald-300/60">seen = {"{}"}</span>
            </pre>
            <div className="space-y-2 border-t border-slate-700/60 p-3 text-sm">
              <p className="mr-10 rounded-lg bg-slate-800 px-3 py-2 text-slate-200">
                Why is my loop so slow?
              </p>
              <p className="ml-10 rounded-lg bg-emerald-900/30 px-3 py-2 text-slate-200">
                Look at line 4. What do you have to re-check for every number? Is there something
                you could remember instead?
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <h2 className="mb-8 text-2xl font-semibold tracking-tight">What you get</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="card p-5">
              <h3 className="mb-2 font-medium text-emerald-300">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-slate-400">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-slate-800 bg-slate-950/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-16">
          <h2 className="mb-8 text-2xl font-semibold tracking-tight">How it works</h2>
          <ol className="grid gap-6 sm:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.n} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-500/15 font-mono text-sm font-semibold text-emerald-300">
                  {step.n}
                </span>
                <div>
                  <h3 className="font-medium">{step.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        VoidCode. Built to practice, not to copy.
      </footer>
    </main>
  );
}

import HomeActions from "@/components/HomeActions";
import HomeMotion from "@/components/HomeMotion";
import VoidWordmark from "@/components/VoidWordmark";

const FEATURES = [
  {
    title: "Keen, the mentor",
    body: "Stuck? Ask, or just wait. Keen reads your code, highlights the suspicious line and gives hints. It never hands you the full solution.",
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
    body: "Use the mic to ask a question and let Keen answer out loud while you keep your hands on the keyboard.",
  },
];

const STEPS = [
  { title: "Pick a problem", body: "Start with an easy one and work up." },
  { title: "Write and run", body: "Monaco editor, all test cases on submit, verdict in seconds." },
  { title: "Get unstuck", body: "Ask Keen for a nudge instead of looking up the answer." },
];

export default function Home() {
  return (
    <main className="flex-1 bg-paper text-ink">
      <HomeMotion />

      {/* Moving the mouse anywhere in this section wakes Keen */}
      <section className="flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center overflow-hidden px-4 py-16 text-center">
        <VoidWordmark />
        <p className="pop mt-12 max-w-xl text-lg text-ink/60 [--d:0.1s] sm:text-xl">
          Solve problems. <span className="text-ink">Get hints, not answers.</span>
        </p>
        <HomeActions />
      </section>

      <section className="bg-ink text-paper">
        <div className="mx-auto w-full max-w-6xl px-4 py-24">
          <h2 className="mb-12 text-4xl font-semibold tracking-tight">What you get</h2>
          <div data-reveal className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="border-t-2 border-paper pt-5">
                <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-paper/65">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto w-full max-w-6xl px-4 py-24">
          <h2 className="mb-12 text-4xl font-semibold tracking-tight">How it works</h2>
          <ol data-reveal className="grid gap-x-8 gap-y-10 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="border-t-2 border-ink pt-5">
                <span className="text-5xl font-semibold tracking-tight">{i + 1}</span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-ink/60">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="border-t border-ink/15 py-6 text-center text-xs text-ink/50">
        VoidCode. Built to practice, not to copy.
      </footer>
    </main>
  );
}

# VoidCode

A LeetCode-style practice site that runs on your own computer, with **Keen**: an AI mentor (a
meerkat) who reads your code, sees why a test failed, and asks the question that helps you find the
answer yourself. He never hands over the solution.

![VoidCode home page](docs/screenshots/home.png)

![Solving a problem with Keen](docs/screenshots/workspace.png)

## What it does

- **Real judge.** Python, JavaScript, Java and C++ run in Docker containers with no network and with
  time, memory and output limits. You get a verdict and the result of every test.
- **A mentor, not a solver.** Keen starts with a question, then names the idea, then the approach.
  One line of code is the most he ever gives.
- **He sees what you see.** The failing input, the expected output and what your program printed.
  Hidden tests stay hidden from him too.
- **He speaks first.** After every run, when you go quiet, or while you type (Watch mode).
- **Voice.** Talk to him hands-free in the browser, and interrupt him any time.
- **Accounts.** Email code or Google login, progress per problem, dark and light theme.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer, and [Docker](https://www.docker.com) running.

```bash
git clone https://github.com/VoidLakshay/VoidCode.git
cd VoidCode
npm install
cp .env.example .env
```

Open `.env` and fill in:

1. `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`: two different random strings. Run this twice:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. `ANTHROPIC_API_KEY`: your own key from the [Claude Console](https://platform.claude.com). Keen uses
   it, and you pay Anthropic for what you use. Leave it empty and everything except Keen still works.
3. `ADMIN_EMAIL` and `ADMIN_PASSWORD` (optional): your own admin account. You can log in with it right
   away, without registering.

Then:

```bash
docker compose up -d --wait   # PostgreSQL + RabbitMQ
npm run setup                 # tables, 150 problems, language images (about 2 GB, once)
npm run dev:local             # the site and the judge
```

Open <http://localhost:3000> and register. **No email setup is needed:** the 6-digit code is printed in
the terminal where `dev:local` runs.

Next time you only need `docker compose up -d --wait` and `npm run dev:local`.

If port 5432 or 5672 is already in use, start the containers on other ports, for example
`POSTGRES_PORT=5433 docker compose up -d --wait`, and change the port in `.env` too.

### Optional extras

| What                | How                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------- |
| Real emails         | `EMAIL_USER` and `EMAIL_PASS` (a Gmail app password)                                         |
| Google login        | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, redirect URI `<site>/api/auth/google/callback`   |
| Other Claude models | `MENTOR_MODEL` (answers), `MENTOR_LIGHT_MODEL` (quick checks)                                |
| HD voice            | A [LiveKit](https://livekit.io) project, an admin account, and `npm run voice-agent`         |
| Change the admin    | Edit `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then `npm run db:admin`                             |
| Daily AI limits     | `CHAT_CALLS_PER_DAY` and `LIGHT_CALLS_PER_DAY` in [src/agent/config.ts](src/agent/config.ts) |

### Keen without paying: a local model

Keen can also run on a free, open model on your own computer with [Ollama](https://ollama.com). Pick one
that fits your graphics card:

| Your computer                  | Model             | Download | Notes                                         |
| ------------------------------ | ----------------- | -------- | --------------------------------------------- |
| 6 GB graphics card, 16 GB RAM  | `qwen3:8b`        | 5.2 GB   | A small part may run on the CPU, a bit slower |
| 8 GB graphics card or more     | `qwen3.5:9b`      | 6.6 GB   | Newer                                         |
| 24 GB graphics card, 32 GB RAM | `qwen3-coder:30b` | 19 GB    | The biggest, made for code                    |

```bash
ollama pull qwen3:8b
OLLAMA_CONTEXT_LENGTH=16384 ollama serve   # the default of 4096 is too small for Keen
```

If Ollama already runs in the background (on Windows it does), set the context length in its settings
instead. Then in `.env`:

```bash
ANTHROPIC_BASE_URL="http://localhost:11434"
ANTHROPIC_API_KEY="ollama"
MENTOR_MODEL="qwen3:8b"
MENTOR_LIGHT_MODEL="qwen3:8b"
```

Keen was written for and tested with Claude. We have not tested local models: expect weaker hints, and a
small model that sometimes forgets his rules. `MENTOR_MODEL="claude-haiku-5-5"` is the cheap choice with
Claude.

## System design

![Architecture of VoidCode](docs/architecture.png)

The drawing can be edited: open [docs/architecture.excalidraw](docs/architecture.excalidraw) on
[excalidraw.com](https://excalidraw.com).

**Submitting code (1 to 7).** The site saves the submission as `QUEUED`, puts its id in RabbitMQ and
answers at once. The judge is a separate process: it takes the id, loads the code and the tests,
compiles once, and runs each test in a new container until one fails. Meanwhile the browser asks for
the result every second.

**Asking Keen (8 and 9).** The server checks the login and the daily limit, adds the last run and the
student's history, and asks Claude. The reply is streamed. His actions (highlight a line, offer a ghost
line, run the tests) are checked on the server before the browser does them.

**Why a queue?** Running code is slow and heavy. With a queue the site stays fast, submissions wait
their turn, and the judge can live on another machine.

**What if something breaks half way?** A submission is never lost and never gets two results. The code is
in [judge-worker/jobs.ts](judge-worker/jobs.ts).

| Problem                              | Solution                                                           |
| ------------------------------------ | ------------------------------------------------------------------ |
| The browser sends the same run twice | Idempotency key: the second request gets the first submission back |
| RabbitMQ is down                     | The row in the database is the outbox: the worker sends it later   |
| RabbitMQ delivers a message twice    | Atomic claim: only one worker can go from `QUEUED` to `RUNNING`    |
| The worker crashes                   | Its 30 second lease runs out and the submission is queued again    |
| A slow worker wakes up too late      | Fencing token: its old result is refused                           |
| Docker fails                         | 3 attempts (after 2 and 10 seconds), then "Judge error"            |

### Where things are

| Folder                           | What is inside                                        |
| -------------------------------- | ----------------------------------------------------- |
| [src/agent](src/agent)           | Keen: prompt, tools, guard, voice. Has its own README |
| [src/app/api](src/app/api)       | The API routes                                        |
| [src/components](src/components) | The UI. `Workspace.tsx` is the page where you solve   |
| [src/lib](src/lib)               | Database, login check, rate limit, queue              |
| [judge-worker](judge-worker)     | The judge and the Docker sandbox                      |
| [livekit-agent](livekit-agent)   | HD voice worker (optional)                            |
| [prisma](prisma)                 | Database schema, migrations and the problems          |
| [scripts](scripts)               | Test conversations for Keen, 3D meerkat, the diagram  |

Built with Next.js 16, React 19, TypeScript, Tailwind CSS, Prisma, PostgreSQL, RabbitMQ, Docker and the
Claude API.

## Known limits

- The runtime shown includes the start of the container, so it is higher than the real one.
- The judge runs 2 submissions at once (`JUDGE_CONCURRENCY` in `.env`). More need more CPU and
  memory.
- Containers share the kernel of the machine. That is fine for you and your friends. For a public site,
  put the judge on its own machine and add stronger isolation such as gVisor.
- Problems are added in [prisma/problems](prisma/problems) or with the admin API. There is no admin page yet.

## Credits

- Theme toggle based on [Skiper UI](https://gxuri.me) (Skiper 26), after [theme-toggle-effect](https://github.com/rudrodip/theme-toggle-effect) by rudrodip.

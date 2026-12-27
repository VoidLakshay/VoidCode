# Keen (the mentor agent)

Everything about Keen lives in this folder, so it is easy to find and change.

| File         | What it is                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.ts`  | Numbers (idle nudge, watch mode, daily limits, call silence) and shared types                                                                                                   |
| `prompt.ts`  | The system prompt, the security rules, and how the student's code is wrapped                                                                                                    |
| `tools.ts`   | The tools Keen can use in the editor (highlight, ghost line, run tests, open problem)                                                                                           |
| `notes.ts`   | Private notes per problem (the right idea, common bugs). Never shown to students                                                                                                |
| `request.ts` | Checks the JSON the browser sends                                                                                                                                               |
| `keen.ts`    | `runKeen()`: calls Claude, checks the tool calls, returns reply + actions. Models: chat = Sonnet 5.5, watch/nudge = Haiku 5.5 (override with MENTOR_MODEL / MENTOR_LIGHT_MODEL) |
| `client.ts`  | Browser side: sends the question and reads the streamed answer                                                                                                                  |
| `guard.ts`   | Strips long code blocks from a reply, even if the model was tricked into writing one                                                                                            |
| `voice.ts`   | Browser helpers: voice choice, echo check, text cleanup for speech                                                                                                              |

Outside this folder:

- `src/app/api/mentor/route.ts`: the HTTP wrapper (login check, daily limit, load problem and progress, call `runKeen`)
- `src/lib/studentProgress.ts`: what Keen remembers about a student, read from their submissions
- `src/lib/savedChat.ts`: keeps the chat in the browser across reloads
- `src/lib/rateLimit.ts`: the counters behind the daily limits
- `src/components/Workspace.tsx`: the chat panel, voice call, Watch mode, editor effects
- `scripts/mentor-scenarios.ts`: simulated students, also used to compare models

Modes: `chat` (the student asked), `nudge` (the student went quiet), `watch` (the student is
typing and Keen checks, but stays quiet unless it has something useful to say), `result` (the
code was just judged, Keen talks about the outcome).

## One answer, step by step

1. `Workspace.tsx` calls `askKeen()` with the code and the chat.
2. The route checks the login and the daily limit. A refusal is a normal JSON error.
3. It loads the last run and the student's history. For a failed **public** test Keen sees the
   input, the expected output and what the program printed. A hidden test is only a verdict.
4. `runKeen()` asks Claude. The words are streamed to the browser, one JSON event per line
   (`MentorEvent`): `text` while Keen writes, then `done` with the checked reply and actions.
5. The live text stops at the first code block; the full reply in `done` has been through
   `guard.ts` and replaces it.

## HD voice (LiveKit)

Two voices exist:

- **Call** (everyone): the browser's own speech recognition and voice. Free, but robotic.
- **HD call** (admins only for now): LiveKit does the listening and speaking.

How HD works. The worker has **no LLM**: it is only ears and a mouth. The thinking stays in
`/api/mentor`, so login, the editor context, tools and the injection guards stay in one place.

```
mic -> LiveKit worker (speech-to-text) --"heard"--> browser -> /api/mentor (Claude)
speakers <- LiveKit worker (text-to-speech) <--"say"-- browser <- Keen's reply
```

- `liveProtocol.ts`: the few messages sent between browser and worker.
- `liveVoice.ts`: browser side (joins the private room, plays audio, opens the mic).
- `../../livekit-agent/main.ts`: the worker. Run it with `npm run voice-agent`.
- `../app/api/livekit/token/route.ts`: gives the browser a ticket. **This is where the admin
  lock lives** (user.role must be `ADMIN`), not in the button.
- Env: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. Optional: `KEEN_STT_MODEL`,
  `KEEN_TTS_MODEL`, `KEEN_TTS_VOICE`.

Make yourself admin (after `npx prisma migrate dev`):
set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` and run `npm run db:admin`.

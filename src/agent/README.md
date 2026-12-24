# Ducky (the mentor agent)

Everything about Ducky lives in this folder, so it is easy to find and change.

| File         | What it is                                                                                                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.ts`  | Numbers (idle nudge, watch mode, call silence) and shared types                                                                                                                  |
| `prompt.ts`  | The system prompt, the security rules, and how the student's code is wrapped                                                                                                     |
| `tools.ts`   | The tools Ducky can use in the editor (highlight, ghost line, run tests, open problem)                                                                                           |
| `notes.ts`   | Private notes per problem (the right idea, common bugs). Never shown to students                                                                                                 |
| `request.ts` | Checks the JSON the browser sends                                                                                                                                                |
| `ducky.ts`   | `runDucky()`: calls Claude, checks the tool calls, returns reply + actions. Models: chat = Sonnet 5.5, watch/nudge = Haiku 5.5 (override with MENTOR_MODEL / MENTOR_LIGHT_MODEL) |
| `guard.ts`   | Strips long code blocks from a reply, even if the model was tricked into writing one                                                                                             |
| `voice.ts`   | Browser helpers: voice choice, echo check, text cleanup for speech                                                                                                               |

Outside this folder:

- `src/app/api/mentor/route.ts`: the HTTP wrapper (login check, load problem, call `runDucky`)
- `src/components/Workspace.tsx`: the chat panel, voice call, Watch mode, editor effects
- `scripts/mentor-scenarios.ts`: simulated students, also used to compare models

Modes: `chat` (the student asked), `nudge` (the student went quiet), `watch` (the student is
typing and Ducky checks, but stays quiet unless it has something useful to say).

## HD voice (LiveKit)

Two voices exist:

- **Call** (everyone): the browser's own speech recognition and voice. Free, but robotic.
- **HD call** (admins only for now): LiveKit does the listening and speaking.

How HD works. The worker has **no LLM**: it is only ears and a mouth. The thinking stays in
`/api/mentor`, so login, the editor context, tools and the injection guards stay in one place.

```
mic -> LiveKit worker (speech-to-text) --"heard"--> browser -> /api/mentor (Claude)
speakers <- LiveKit worker (text-to-speech) <--"say"-- browser <- Ducky's reply
```

- `liveProtocol.ts`: the few messages sent between browser and worker.
- `liveVoice.ts`: browser side (joins the private room, plays audio, opens the mic).
- `../../livekit-agent/main.ts`: the worker. Run it with `npm run voice-agent`.
- `../app/api/livekit/token/route.ts`: gives the browser a ticket. **This is where the admin
  lock lives** (user.role must be `ADMIN`), not in the button.
- Env: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. Optional: `DUCKY_STT_MODEL`,
  `DUCKY_TTS_MODEL`, `DUCKY_TTS_VOICE`.

Make yourself admin (after `npx prisma migrate dev`):
`UPDATE "User" SET role = 'ADMIN' WHERE email = '<your email>';`

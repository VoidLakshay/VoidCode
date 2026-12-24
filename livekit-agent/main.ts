// HD voice worker for Ducky: the ears and the mouth only.
//
//   student's mic -> speech-to-text -> "heard" message -> browser -> /api/mentor (Claude)
//   Claude's reply -> "say" message -> text-to-speech -> student's speakers
//
// The thinking stays in the Next.js app (src/agent/ducky.ts), so login, the editor context,
// the tools and the prompt-injection guards all stay in one place. This worker has no LLM.
// LiveKit handles the hard voice parts: noise, echo, turn detection and real barge-in.
//
// Run:  npm run voice-agent         (dev, connects to your LiveKit Cloud project)
//       npm run voice-agent:start   (production)

import { ServerOptions, cli, defineAgent, inference, voice } from "@livekit/agents";
import { RoomEvent } from "@livekit/rtc-node";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  VOICE_TOPIC,
  decodeMessage,
  encodeMessage,
  type BrowserMessage,
  type WorkerMessage,
} from "../src/agent/liveProtocol.ts";

const here = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(here, "../.env") });

const TTS_MODEL = process.env.DUCKY_TTS_MODEL ?? "cartesia/sonic-3";
// A default Cartesia voice from the LiveKit docs. Pick another in play.cartesia.ai/voices.
const TTS_VOICE = process.env.DUCKY_TTS_VOICE ?? "9626c31c-bec5-4cca-baa8-f8ba9e84c8bc";
const STT_MODEL = process.env.DUCKY_STT_MODEL ?? "deepgram/nova-3";

export default defineAgent({
  entry: async (ctx) => {
    const session = new voice.AgentSession({
      stt: new inference.STT({ model: STT_MODEL, language: "en-IN" } as never),
      tts: new inference.TTS({ model: TTS_MODEL, voice: TTS_VOICE } as never),
      turnHandling: {
        turnDetection: new inference.TurnDetector(),
      },
    });

    function send(message: WorkerMessage) {
      ctx.room.localParticipant
        ?.publishData(encodeMessage(message), { reliable: true, topic: VOICE_TOPIC })
        .catch(() => {});
    }

    // No LLM here: when the student finishes a turn, hand the words to the browser and stop.
    const agent = voice.Agent.create({
      instructions: "You only speak what you are told to say.",
      onUserTurnCompleted(_ctx, _chatCtx, newMessage) {
        const text = newMessage.textContent?.trim();
        if (text) send({ t: "heard", text });
        throw new voice.StopResponse();
      },
    });

    session.on(voice.AgentSessionEventTypes.AgentStateChanged, (event) => {
      const state = event.newState;
      if (
        state === "speaking" ||
        state === "listening" ||
        state === "thinking" ||
        state === "idle"
      ) {
        send({ t: "state", state });
      }
    });
    session.on(voice.AgentSessionEventTypes.UserStateChanged, (event) => {
      if (event.newState === "speaking") send({ t: "user_speaking" });
    });

    ctx.room.on(RoomEvent.DataReceived, (payload, _participant, _kind, topic) => {
      if (topic !== VOICE_TOPIC) return;
      const message = decodeMessage<BrowserMessage>(payload);
      if (!message) return;

      if (message.t === "say" && typeof message.text === "string" && message.text.trim()) {
        // Cap the length: a reply is a few sentences, never a wall of text.
        session.say(message.text.slice(0, 1200));
      } else if (message.t === "stop") {
        session.interrupt();
      }
    });

    await session.start({ agent, room: ctx.room });
    await ctx.connect();
  },
});

cli.runApp(new ServerOptions({ agent: fileURLToPath(import.meta.url) }));

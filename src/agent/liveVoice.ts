// Browser side of HD voice (LiveKit). Connects to a private room where the voice worker
// (livekit-agent/main.ts) listens and speaks. See liveProtocol.ts for the messages.

import { RoomEvent, Track, type Room } from "livekit-client";
import {
  VOICE_TOPIC,
  decodeMessage,
  encodeMessage,
  type BrowserMessage,
  type WorkerMessage,
} from "./liveProtocol";

export interface LiveVoice {
  say(text: string): void;
  stop(): void;
  disconnect(): void;
}

export interface LiveVoiceHandlers {
  onMessage(message: WorkerMessage): void;
  onClosed(): void;
}

export async function connectLiveVoice(
  credentials: { token: string; url: string },
  handlers: LiveVoiceHandlers,
): Promise<LiveVoice> {
  // Loaded only when someone starts an HD call: the library is large.
  const { Room: RoomClass } = await import("livekit-client");
  const room: Room = new RoomClass({ echoCancellation: true } as never);
  const audioElements: HTMLMediaElement[] = [];

  room.on(RoomEvent.TrackSubscribed, (track) => {
    if (track.kind === Track.Kind.Audio) {
      const element = track.attach();
      document.body.appendChild(element);
      audioElements.push(element);
    }
  });
  room.on(RoomEvent.DataReceived, (payload, _participant, _kind, topic) => {
    if (topic !== VOICE_TOPIC) return;
    const message = decodeMessage<WorkerMessage>(payload);
    if (message) handlers.onMessage(message);
  });
  room.on(RoomEvent.Disconnected, () => handlers.onClosed());

  await room.connect(credentials.url, credentials.token);
  // Unlock audio playback (browsers block it until a click) and open the microphone.
  await room.startAudio();
  await room.localParticipant.setMicrophoneEnabled(true, {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  });

  function send(message: BrowserMessage) {
    void room.localParticipant
      .publishData(encodeMessage(message), { reliable: true, topic: VOICE_TOPIC })
      .catch(() => {});
  }

  return {
    say: (text) => send({ t: "say", text }),
    stop: () => send({ t: "stop" }),
    disconnect: () => {
      void room.disconnect();
      for (const element of audioElements) element.remove();
    },
  };
}

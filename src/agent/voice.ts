// Browser-side helpers for Ducky's voice. No React in here, just small pure functions.

// What the microphone heard so far, as one sentence. Chrome may report several results.
export function transcriptOf(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
  return Array.from(results)
    .map((result) => result[0]?.transcript ?? "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// Text for the speech engine: no markdown symbols, no links, nothing it would read out loud.
export function toSpeakable(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " (some code) ")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[`*_#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Browsers ship very different voices. Prefer the natural ones (Edge "Natural", Chrome "Google").
// Returns -1 for voices that are not English.
export function rankVoice(voice: SpeechSynthesisVoice): number {
  if (!voice.lang.toLowerCase().startsWith("en")) return -1;
  let score = 0;
  if (/natural|neural|online/i.test(voice.name)) score += 50;
  if (/google/i.test(voice.name)) score += 30;
  if (voice.lang.toLowerCase() === "en-in") score += 10;
  else if (/^en-(us|gb)$/i.test(voice.lang)) score += 5;
  return score;
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

// While Ducky talks, the microphone can hear Ducky through the speakers. If most of the words
// "heard" are words Ducky is saying, it is an echo, not the student.
export function isEcho(heard: string, spoken: string): boolean {
  const heardWords = words(heard);
  if (heardWords.length === 0) return true;

  const spokenWords = new Set(words(spoken));
  const hits = heardWords.filter((word) => spokenWords.has(word)).length;
  return hits / heardWords.length >= 0.6;
}

// A real interruption: at least two words, and not just Ducky's own voice coming back.
export function isInterruption(heard: string, spoken: string): boolean {
  return words(heard).length >= 2 && !isEcho(heard, spoken);
}

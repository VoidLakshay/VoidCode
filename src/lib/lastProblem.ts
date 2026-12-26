// The problem this browser had open last, so "Start solving" can go straight back to it.
const KEY = "voidcode:last-problem";

export function lastProblem(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // storage is blocked
  }
}

export function setLastProblem(id: string | null) {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: the button falls back to the last submission.
  }
}

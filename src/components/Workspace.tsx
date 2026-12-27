"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Editor, { type OnMount } from "@monaco-editor/react";
import {
  CALL_IDLE_HANGUP_MS,
  CALL_SILENCE_MS,
  IDLE_NUDGE_SECONDS,
  MAX_NUDGES_PER_PROBLEM,
  MAX_WATCH_REVIEWS_PER_PROBLEM,
  WATCH_MIN_CHANGE_CHARS,
  WATCH_MIN_GAP_SECONDS,
  WATCH_QUIET_SECONDS,
  type MentorAction,
  type MentorMode,
} from "@/agent/config";
import { askKeen } from "@/agent/client";
import { connectLiveVoice, type LiveVoice } from "@/agent/liveVoice";
import type { WorkerMessage } from "@/agent/liveProtocol";
import { isEcho, isInterruption, rankVoice, toSpeakable, transcriptOf } from "@/agent/voice";
import { apiFetch } from "@/lib/apiFetch";
import { setLastProblem } from "@/lib/lastProblem";
import { forgetChat, loadChat, saveChat } from "@/lib/savedChat";
import { useAuth } from "@/components/AuthProvider";
import { DifficultyBadge, VerdictBadge } from "@/components/badges";
import KeenAvatar from "@/components/KeenAvatar";
import TestResults from "@/components/TestResults";
import { useTheme } from "@/components/theme";
import type { SubmissionDetails } from "@/lib/submissionDetails";

interface Problem {
  id: string;
  title: string;
  difficulty: string;
  description: string;
  constraints: string;
  testCases: { id: string; input: string; expectedOutput: string }[];
}

interface SubmissionState {
  id: string;
  status: string;
  verdict: string | null;
  executionTime: number | null;
  details?: SubmissionDetails | null;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** Local notice (network error, login needed). Shown in the chat, never sent to the model. */
  error?: boolean;
}

type CodeEditor = Parameters<OnMount>[0];
type MonacoApi = Parameters<OnMount>[1];

// Minimal typing for the browser speech API (not in lib.dom for all browsers).
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
}

const LANGUAGES = [
  { label: "JavaScript", api: "JAVASCRIPT", monaco: "javascript" },
  { label: "Python", api: "PYTHON", monaco: "python" },
  { label: "Java", api: "JAVA", monaco: "java" },
  { label: "C++", api: "C++", monaco: "cpp" },
] as const;

type ApiLanguage = (typeof LANGUAGES)[number]["api"];

// Every language is a plain stdin -> stdout program.
const STARTERS: Record<ApiLanguage, string> = {
  JAVASCRIPT: `const lines = require("fs").readFileSync(0, "utf8").trim().split("\\n");

// write your solution here
console.log(lines[0]);
`,
  PYTHON: `import sys

data = sys.stdin.read().split()

# write your solution here
print(data[0])
`,
  JAVA: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        // write your solution here
        System.out.println(sc.next());
    }
}
`,
  "C++": `#include <iostream>
using namespace std;

int main() {
    // write your solution here
    string s;
    cin >> s;
    cout << s << endl;
    return 0;
}
`,
};

const HIGHLIGHT_MS = 8000;

// JUDGE_FAILED: the judge itself broke (Docker is off, for example), so there is no verdict.
const FINISHED = ["COMPLETED", "QUEUE_FAILED", "JUDGE_FAILED"];

export default function Workspace({ problem }: { problem: Problem }) {
  const theme = useTheme();
  const router = useRouter();
  const { user, reload: reloadProgress } = useAuth();

  const [language, setLanguage] = useState<ApiLanguage>("PYTHON");
  const [codes, setCodes] = useState<Record<ApiLanguage, string>>(STARTERS);
  const [submission, setSubmission] = useState<SubmissionState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [thinking, setThinking] = useState(false);
  // The reply Keen is writing right now. It joins `chat` once it is finished.
  const [liveReply, setLiveReply] = useState("");
  const [speakReplies, setSpeakReplies] = useState(false);
  const [listening, setListening] = useState(false);
  const [call, setCall] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [watch, setWatch] = useState(false);
  const [hd, setHd] = useState(false);
  const [hdConnecting, setHdConnecting] = useState(false);

  const code = codes[language];
  const monacoLanguage = LANGUAGES.find((l) => l.api === language)!.monaco;

  // Editor handles and mentor effects live in refs: they must not trigger renders.
  const editorRef = useRef<CodeEditor | null>(null);
  const monacoRef = useRef<MonacoApi | null>(null);
  const highlightRef = useRef<ReturnType<CodeEditor["createDecorationsCollection"]> | null>(null);
  const ghostRef = useRef<ReturnType<CodeEditor["createDecorationsCollection"]> | null>(null);
  const suggestionRef = useRef<{ afterLine: number; text: string } | null>(null);
  const suggestKeyRef = useRef<{ set: (value: boolean) => void } | null>(null);
  const acceptingRef = useRef(false);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  // Voice call mode: keep listening, pause while Keen talks.
  const callRef = useRef(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const voiceNameRef = useRef("");
  const speakingRef = useRef(false);
  const pendingSpeechRef = useRef("");
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRecRef = useRef<SpeechRecognitionLike | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Latest values for callbacks that outlive a render (timers, editor commands).
  const chatRef = useRef(chat);
  const submissionRef = useRef(submission);
  const codeRef = useRef(code);
  const languageRef = useRef(language);
  const speakRef = useRef(speakReplies);
  const busyRef = useRef(false);
  const submittingRef = useRef(false);
  const submitRef = useRef<() => Promise<void>>(async () => {});
  const mountedRef = useRef(false);
  const nudgeRef = useRef<() => Promise<void>>(async () => {});
  const lastActivityRef = useRef(0);
  const nudgesRef = useRef(0);
  const nudgesDisabledRef = useRef(false);
  // Barge-in: what Keen is saying now, the request in flight, and which utterance is current.
  const spokenTextRef = useRef("");
  const abortRef = useRef<AbortController | null>(null);
  const speakIdRef = useRef(0);
  const callActivityRef = useRef(0);
  // HD voice (LiveKit): a worker does the listening and speaking, we do the thinking.
  const hdRef = useRef(false);
  const liveRef = useRef<LiveVoice | null>(null);
  // Watch mode.
  const watchRef = useRef(false);
  const lastEditRef = useRef(0);
  const lastWatchAtRef = useRef(0);
  const lastWatchedCodeRef = useRef("");
  const watchReviewsRef = useRef(0);
  const watchRunRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    chatRef.current = chat;
    submissionRef.current = submission;
    codeRef.current = code;
    languageRef.current = language;
    speakRef.current = speakReplies;
    submittingRef.current = submitting;
    watchRef.current = watch;
  });

  // Remember when the student last typed (Watch mode waits for a pause).
  useEffect(() => {
    lastEditRef.current = Date.now();
  }, [code]);

  // "Start solving" on the home page comes back to this problem.
  useEffect(() => setLastProblem(problem.id), [problem.id]);

  // Keep the student's code across reloads (per problem, all languages).
  const storageKey = `voidcode:code:${problem.id}`;
  // State, not a ref: saving must wait for the render that already has the restored code,
  // otherwise the starter code overwrites the saved one.
  const [codeRestored, setCodeRestored] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (saved && typeof saved === "object") {
        // Restoring from localStorage can only happen after mount.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCodes((prev) => ({ ...prev, ...saved.codes }));
        if (LANGUAGES.some((l) => l.api === saved.language)) {
          setLanguage(saved.language);
        }
      }
    } catch {
      // Corrupt or blocked storage: start from the templates.
    }
    setCodeRestored(true);
  }, [storageKey]);

  useEffect(() => {
    if (!codeRestored) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ language, codes }));
    } catch {
      // Storage full or blocked: not worth bothering the student.
    }
  }, [codeRestored, storageKey, language, codes]);

  // Keep the chat across reloads too. The user is known a moment after the page opens.
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const saved = loadChat(userId, problem.id);
    // Restoring from localStorage can only happen after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChat((current) => (current.length > 0 ? current : saved));
  }, [userId, problem.id]);

  useEffect(() => {
    if (!userId) return;
    const messages = chat.filter((m) => !m.error);
    // An empty chat is either "not restored yet" or just cleared (see clearChat).
    if (messages.length > 0) saveChat(userId, problem.id, messages);
  }, [userId, problem.id, chat]);

  function clearChat() {
    stopKeen();
    if (userId) forgetChat(userId, problem.id);
    setChat([]);
  }

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, thinking, liveReply]);

  // ------------------------------------------------------------ editor effects

  const clearHighlight = useCallback(() => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    highlightRef.current?.clear();
  }, []);

  const clearSuggestion = useCallback(() => {
    suggestionRef.current = null;
    suggestKeyRef.current?.set(false);
    ghostRef.current?.clear();
  }, []);

  const highlightLine = useCallback(
    (line: number) => {
      const editor = editorRef.current;
      const monaco = monacoRef.current;
      if (!editor || !monaco) return;

      clearHighlight();
      highlightRef.current = editor.createDecorationsCollection([
        {
          range: new monaco.Range(line, 1, line, 1),
          options: { isWholeLine: true, className: "keen-highlight" },
        },
      ]);
      editor.revealLineInCenterIfOutsideViewport(line);
      highlightTimerRef.current = setTimeout(clearHighlight, HIGHLIGHT_MS);
    },
    [clearHighlight],
  );

  const suggestLine = useCallback(
    (afterLine: number, text: string) => {
      const editor = editorRef.current;
      const monaco = monacoRef.current;
      const model = editor?.getModel();
      if (!editor || !monaco || !model || afterLine > model.getLineCount()) return;

      clearSuggestion();
      const column = model.getLineMaxColumn(afterLine);
      suggestionRef.current = { afterLine, text };
      suggestKeyRef.current?.set(true);
      ghostRef.current = editor.createDecorationsCollection([
        {
          range: new monaco.Range(afterLine, column, afterLine, column),
          options: {
            after: { content: `   \u21E5 ${text}`, inlineClassName: "keen-ghost" },
          },
        },
      ]);
      editor.revealLineInCenterIfOutsideViewport(afterLine);
    },
    [clearSuggestion],
  );

  const acceptSuggestion = useCallback(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const model = editor?.getModel();
    const suggestion = suggestionRef.current;
    if (!editor || !monaco || !model || !suggestion) return;

    const lineText = model.getLineContent(suggestion.afterLine);
    const indent = (lineText.match(/^\s*/)?.[0] ?? "") + (/[:{]\s*$/.test(lineText) ? "    " : "");
    const column = model.getLineMaxColumn(suggestion.afterLine);

    acceptingRef.current = true;
    editor.executeEdits("keen", [
      {
        range: new monaco.Range(suggestion.afterLine, column, suggestion.afterLine, column),
        text: `\n${indent}${suggestion.text}`,
      },
    ]);
    acceptingRef.current = false;
    clearSuggestion();
  }, [clearSuggestion]);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    suggestKeyRef.current = editor.createContextKey<boolean>("keenSuggestion", false);

    // Ctrl/Cmd + Enter runs the tests.
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (!submittingRef.current) {
        void submitRef.current();
      }
    });

    // Tab accepts Keen's ghost line, but only while one is showing.
    editor.addCommand(monaco.KeyCode.Tab, acceptSuggestion, "keenSuggestion");

    editor.onDidChangeModelContent(() => {
      lastActivityRef.current = Date.now();
      if (!acceptingRef.current) {
        clearSuggestion();
      }
    });
  };

  // ------------------------------------------------------------------ submit

  async function submit() {
    setSubmitting(true);
    setSubmitError("");
    setSubmission(null);

    try {
      const request: RequestInit = {
        method: "POST",
        // One key per click: if the connection drops and we send it again, it still runs once.
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          problemId: problem.id,
          code: codeRef.current,
          language: languageRef.current,
        }),
      };
      const res = await apiFetch("/api/submissions", request).catch(async () => {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return apiFetch("/api/submissions", request);
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setSubmitError("Please login to run your code.");
        return;
      }

      if (!res.ok) {
        setSubmitError(data.message ?? "Submit failed");
        return;
      }

      const id: string = data.submission.id;
      setSubmission({ id, status: "QUEUED", verdict: null, executionTime: null });

      // Poll until the worker finishes (max ~60 s).
      for (let i = 0; i < 60; i++) {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const pollRes = await apiFetch(`/api/submissions/${id}`);

        if (!pollRes.ok) {
          continue;
        }

        const pollData = await pollRes.json();
        const current: SubmissionState = pollData.submission;
        setSubmission(current);

        if (FINISHED.includes(current.status)) {
          void reloadProgress();
          if (current.status === "COMPLETED") void explainResult(id);
          return;
        }
      }

      setSubmitError("The result is taking long. Check My submissions in a minute.");
    } catch {
      setSubmitError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    submitRef.current = submit;
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Keen talks about the result by himself. If he is still answering or speaking, he first
  // finishes that (for at most 20 seconds, after that the moment has passed).
  async function explainResult(submissionId: string) {
    for (let i = 0; i < 40 && (busyRef.current || speakingRef.current); i++) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    // The student left the page or started a newer run while we waited.
    if (!mountedRef.current || submissionRef.current?.id !== submissionId) return;
    if (nudgesDisabledRef.current || speakingRef.current) return;

    await askMentor(null, "result");
    lastActivityRef.current = Date.now(); // No idle nudge right after this.
  }

  // ------------------------------------------------------------------ mentor

  function speak(text: string) {
    // HD call: the voice worker speaks, not the browser.
    if (hdRef.current && liveRef.current) {
      liveRef.current.say(toSpeakable(text));
      return;
    }
    if (speakRef.current && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const spoken = toSpeakable(text);
      const utterance = new SpeechSynthesisUtterance(spoken);
      const voice = voicesRef.current.find((v) => v.name === voiceNameRef.current);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }

      // Always track speaking, so the Stop button works. The mic stays on in a call: the
      // student can cut in at any time (see the barge-in check in resumeCall).
      const id = ++speakIdRef.current;
      spokenTextRef.current = spoken;
      speakingRef.current = true;
      setSpeaking(true);
      const done = () => {
        // A cancelled older utterance reports its end late: ignore it.
        if (id !== speakIdRef.current) return;
        speakingRef.current = false;
        setSpeaking(false);
        callActivityRef.current = Date.now();
        if (callRef.current) setTimeout(() => resumeCall(), 300);
      };
      utterance.onend = done;
      utterance.onerror = done;

      window.speechSynthesis.speak(utterance);
    }
  }

  // Stop talking and drop the question Keen is still working on.
  function stopKeen() {
    speakIdRef.current += 1;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    speakingRef.current = false;
    setSpeaking(false);
    abortRef.current?.abort();
    liveRef.current?.stop();
  }

  // ---------------------------------------------------------------- HD call

  // The student finished a sentence (heard by the worker). Answer it, cutting off any
  // question Keen is still working on.
  function answerHeard(text: string, attempt = 0) {
    callActivityRef.current = Date.now();
    if (busyRef.current) {
      if (attempt > 15) return;
      abortRef.current?.abort();
      setTimeout(() => answerHeard(text, attempt + 1), 200);
      return;
    }
    void askMentor(text);
  }

  function onWorkerMessage(message: WorkerMessage) {
    if (message.t === "heard") {
      answerHeard(message.text);
    } else if (message.t === "user_speaking") {
      callActivityRef.current = Date.now();
      // The worker already stops Keen's voice. Also drop the question he is working on.
      if (busyRef.current && !speakingRef.current) abortRef.current?.abort();
    } else if (message.t === "state") {
      const isSpeaking = message.state === "speaking";
      speakingRef.current = isSpeaking;
      setSpeaking(isSpeaking);
      if (isSpeaking) callActivityRef.current = Date.now();
    }
  }

  async function startHd() {
    if (hdRef.current || hdConnecting) return;
    setHdConnecting(true);
    try {
      const res = await apiFetch("/api/livekit/token", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message =
          res.status === 403
            ? "HD voice is admin only for now. The normal Call works for everyone."
            : (data.message ?? "HD voice is not available right now.");
        setChat((c) => [...c, { role: "assistant", content: message, error: true }]);
        return;
      }

      const live = await connectLiveVoice(
        { token: data.token, url: data.url },
        { onMessage: onWorkerMessage, onClosed: () => endHd() },
      );
      liveRef.current = live;
      hdRef.current = true;
      callActivityRef.current = Date.now();
      setSpeakReplies(true);
      speakRef.current = true;
      setHd(true);
    } catch {
      setChat((c) => [
        ...c,
        {
          role: "assistant",
          content:
            "Could not start HD voice. Check the microphone permission and the voice worker.",
          error: true,
        },
      ]);
    } finally {
      setHdConnecting(false);
    }
  }

  function endHd() {
    if (!hdRef.current && !liveRef.current) return;
    hdRef.current = false;
    liveRef.current?.disconnect();
    liveRef.current = null;
    speakingRef.current = false;
    setSpeaking(false);
    setHd(false);
  }

  function runActions(actions: MentorAction[]) {
    for (const action of actions) {
      if (action.type === "highlight_line") {
        highlightLine(action.line);
      } else if (action.type === "suggest_line") {
        suggestLine(action.afterLine, action.text);
      } else if (action.type === "run_tests") {
        if (!submittingRef.current) {
          void submitRef.current();
        }
      } else if (action.type === "open_problem") {
        router.push(`/problems/${action.problemId}`);
      }
    }
  }

  // question === null means: Keen speaks first, and `unasked` says why.
  async function askMentor(
    question: string | null,
    unasked: Exclude<MentorMode, "chat"> = "nudge",
  ) {
    if (busyRef.current) {
      return;
    }

    const isUnasked = question === null;
    const mode: MentorMode = isUnasked ? unasked : "chat";
    let history = chatRef.current;

    if (!isUnasked) {
      history = [...history, { role: "user", content: question }];
      setChat(history);
      setChatInput("");
    }

    busyRef.current = true;
    setThinking(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const answer = await askKeen(
        {
          problemId: problem.id,
          code: codeRef.current,
          language: languageRef.current,
          cursorLine: editorRef.current?.getPosition()?.lineNumber,
          mode,
          // The server adds the editor state, the last run and the student's history.
          messages: history
            .filter((m) => !m.error)
            .slice(-19)
            .map(({ role, content }) => ({ role, content })),
        },
        { signal: controller.signal, onText: setLiveReply },
      );

      if (isUnasked) {
        // Nobody asked, so Keen stays quiet when it fails. Not logged in, not configured or out
        // of daily calls: stop trying on this page.
        if (!answer.ok) {
          nudgesDisabledRef.current ||= [401, 429, 503].includes(answer.status);
          return;
        }
        if (answer.quiet) return;
      }

      const reply = answer.ok
        ? answer.reply
        : answer.status === 401
          ? "Login first to talk to Keen."
          : answer.message;

      setChat([...history, { role: "assistant", content: reply, error: !answer.ok }]);

      if (answer.ok) {
        speak(reply);
        runActions(answer.actions);
      }
    } catch (error) {
      // The student cut in or pressed Stop: nothing to show.
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (!isUnasked) {
        setChat([...history, { role: "assistant", content: "Network error.", error: true }]);
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      busyRef.current = false;
      setThinking(false);
      setLiveReply("");
      // In a voice call, go back to listening (no-op while Keen is speaking).
      resumeCall();
    }
  }

  useEffect(() => {
    nudgeRef.current = () => askMentor(null);
  });

  // Keen speaks first after a quiet period, at most MAX_NUDGES_PER_PROBLEM times.
  useEffect(() => {
    lastActivityRef.current = Date.now();

    const timer = setInterval(() => {
      if (
        nudgesDisabledRef.current ||
        watchRef.current ||
        nudgesRef.current >= MAX_NUDGES_PER_PROBLEM ||
        busyRef.current ||
        submittingRef.current ||
        document.visibilityState !== "visible" ||
        Date.now() - lastActivityRef.current < IDLE_NUDGE_SECONDS * 1000
      ) {
        return;
      }

      nudgesRef.current += 1;
      lastActivityRef.current = Date.now();
      void nudgeRef.current();
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  // Watch mode: after a typing pause, Keen looks at the code and may point at one thing.
  useEffect(() => {
    watchRunRef.current = async () => {
      watchReviewsRef.current += 1;
      lastWatchAtRef.current = Date.now();
      lastWatchedCodeRef.current = codeRef.current;
      await askMentor(null, "watch");
    };
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const current = codeRef.current;
      if (
        !watchRef.current ||
        nudgesDisabledRef.current ||
        busyRef.current ||
        speakingRef.current ||
        submittingRef.current ||
        document.visibilityState !== "visible" ||
        watchReviewsRef.current >= MAX_WATCH_REVIEWS_PER_PROBLEM ||
        now - lastEditRef.current < WATCH_QUIET_SECONDS * 1000 ||
        now - lastWatchAtRef.current < WATCH_MIN_GAP_SECONDS * 1000 ||
        current === STARTERS[languageRef.current] ||
        Math.abs(current.length - lastWatchedCodeRef.current.length) < WATCH_MIN_CHANGE_CHARS
      ) {
        return;
      }
      void watchRunRef.current();
    }, 2000);

    return () => clearInterval(timer);
  }, []);

  // Hang up when nobody has said anything for a while (the mic would stay on for nothing).
  useEffect(() => {
    const timer = setInterval(() => {
      if (
        (callRef.current || hdRef.current) &&
        !speakingRef.current &&
        !busyRef.current &&
        Date.now() - callActivityRef.current > CALL_IDLE_HANGUP_MS
      ) {
        endCall();
        endHd();
        setChat((c) => [
          ...c,
          { role: "assistant", content: "Call ended: it was quiet for a while." },
        ]);
      }
    }, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stop talking and clear editor effects when leaving the page.
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  function toggleListening() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    if (!Recognition) {
      setChat((c) => [
        ...c,
        { role: "assistant", content: "This browser has no voice input. Try Chrome." },
      ]);
      return;
    }

    // Stop Keen from talking over the student.
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    let heard = "";
    recognition.onresult = (event) => {
      heard = transcriptOf(event.results);
    };
    recognition.onend = () => {
      setListening(false);
      if (heard) {
        void askMentor(heard);
      }
    };
    recognition.onerror = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  // ------------------------------------------------------------- voice call

  function getRecognitionCtor() {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition;
  }

  // Send everything the student said since the last question, as one message.
  function flushSpeech() {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    const text = pendingSpeechRef.current.trim();
    if (!text || !callRef.current) {
      pendingSpeechRef.current = "";
      return;
    }

    // Keen is still answering the last question: try again shortly instead of losing this.
    if (busyRef.current) {
      silenceTimerRef.current = setTimeout(flushSpeech, 500);
      return;
    }

    pendingSpeechRef.current = "";
    lastActivityRef.current = Date.now();
    void askMentor(text);
  }

  function resumeCall() {
    if (!callRef.current || activeRecRef.current) {
      return;
    }

    const Recognition = getRecognitionCtor();
    if (!Recognition) {
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    // Keep the latest version of what was heard in this round. Any sound means the student is
    // still talking, so hold back the pending question.
    let heard = "";
    // A round that started while Keen talked and only contains his own voice is thrown away.
    let echoRound = false;
    recognition.onresult = (event) => {
      const text = transcriptOf(event.results);
      if (speakingRef.current || busyRef.current) {
        if (isInterruption(text, spokenTextRef.current)) {
          // The student is talking over Keen: stop his voice and the question he is on.
          echoRound = false;
          stopKeen();
        } else {
          echoRound = isEcho(text, spokenTextRef.current) || echoRound;
          if (echoRound) return;
        }
      }
      heard = text;
      callActivityRef.current = Date.now();
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        endCall();
        setChat((c) => [
          ...c,
          {
            role: "assistant",
            content:
              "I cannot use the microphone. Allow it in the browser and start the call again.",
          },
        ]);
      }
    };
    // The browser stops after a pause; listen again unless the call ended.
    recognition.onend = () => {
      activeRecRef.current = null;
      setListening(false);
      if (heard && !echoRound) {
        pendingSpeechRef.current = `${pendingSpeechRef.current} ${heard}`.trim();
      }
      // Quiet for CALL_SILENCE_MS after the last round: that was the whole question.
      if (pendingSpeechRef.current && callRef.current) {
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(flushSpeech, CALL_SILENCE_MS);
      }
      setTimeout(() => resumeCall(), 300);
    };

    activeRecRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      activeRecRef.current = null;
      setListening(false);
    }
  }

  function startCall() {
    if (!getRecognitionCtor()) {
      setChat((c) => [
        ...c,
        { role: "assistant", content: "This browser has no voice input. Try Chrome." },
      ]);
      return;
    }

    callRef.current = true;
    setCall(true);
    setSpeakReplies(true);
    speakRef.current = true;
    callActivityRef.current = Date.now();
    resumeCall();
  }

  function endCall() {
    callRef.current = false;
    pendingSpeechRef.current = "";
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    stopKeen();
    setCall(false);
    setSpeaking(false);
    setListening(false);
    activeRecRef.current?.stop();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  // Voices load asynchronously. Pick the nicest English one unless the student chose before.
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;

    function loadVoices() {
      const english = window.speechSynthesis
        .getVoices()
        .filter((v) => rankVoice(v) >= 0)
        .sort((a, b) => rankVoice(b) - rankVoice(a));
      if (english.length === 0) return;

      let saved = "";
      try {
        saved = localStorage.getItem("voidcode:voice") ?? "";
      } catch {
        // Storage blocked: fall back to the best voice.
      }

      voicesRef.current = english;
      setVoices(english);
      const chosen = english.some((v) => v.name === saved) ? saved : english[0].name;
      voiceNameRef.current = chosen;
      setVoiceName(chosen);
    }

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, []);

  // Hang up when leaving the page.
  useEffect(() => {
    return () => {
      callRef.current = false;
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      activeRecRef.current?.stop();
      hdRef.current = false;
      liveRef.current?.disconnect();
    };
  }, []);

  const verdict = submission?.verdict;
  const running =
    submitting ||
    (submission != null &&
      !FINISHED.includes(submission.status) &&
      !submitError);

  const VERDICT_HELP: Record<string, string> = {
    WRONG_ANSWER: "Your output differs from the expected output on at least one test.",
    TIME_LIMIT_EXCEEDED: "Your code is too slow on some input. Look for a faster approach.",
    MEMORY_LIMIT_EXCEEDED: "Your code uses too much memory.",
    OUTPUT_LIMIT_EXCEEDED: "Your code printed far more than expected. Check for an endless loop.",
    RUNTIME_ERROR:
      "Your code crashed. Check array bounds, empty input and the Java class name (Main).",
    COMPILATION_ERROR: "Your code did not compile. Java needs public class Main.",
  };

  const SUGGESTIONS = ["Explain the problem simply", "Give me a hint", "Why is my code failing?"];

  return (
    <div className="grid grid-cols-1 gap-3 p-3 lg:h-[calc(100vh-3.5rem)] lg:grid-cols-[1fr_1.4fr_0.9fr]">
      {/* Problem + examples */}
      <section className="card scroll-thin min-h-0 overflow-auto p-5">
        <Link href="/problems" className="text-xs text-slate-500 hover:text-slate-300">
          &larr; All problems
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">{problem.title}</h1>
        <div className="mt-2 mb-4">
          <DifficultyBadge difficulty={problem.difficulty} />
        </div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
          {problem.description}
        </p>

        <h2 className="mt-6 mb-1 text-sm font-semibold text-slate-300">Constraints</h2>
        <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-400">
          {problem.constraints}
        </p>

        {problem.testCases.length > 0 && (
          <>
            <h2 className="mt-6 mb-2 text-sm font-semibold text-slate-300">Examples</h2>
            <div className="space-y-3">
              {problem.testCases.map((testCase, index) => (
                <div
                  key={testCase.id}
                  className="rounded-lg border border-slate-700/60 bg-slate-950/50 p-3 font-mono text-xs"
                >
                  <p className="mb-1 font-sans text-slate-500">Example {index + 1}: input</p>
                  <pre className="whitespace-pre-wrap text-slate-200">{testCase.input.trim()}</pre>
                  <p className="mt-3 mb-1 font-sans text-slate-500">Output</p>
                  <pre className="whitespace-pre-wrap text-slate-200">
                    {testCase.expectedOutput}
                  </pre>
                </div>
              ))}
            </div>
          </>
        )}

        <p className="mt-6 text-xs text-slate-500">
          Read input from stdin and print the answer to stdout.
        </p>
      </section>

      {/* Editor + result */}
      <section className="flex min-h-112 min-w-0 flex-col gap-3 lg:min-h-0">
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => {
              clearSuggestion();
              clearHighlight();
              setLanguage(e.target.value as ApiLanguage);
            }}
            aria-label="Language"
            className="input w-auto"
          >
            {LANGUAGES.map((l) => (
              <option key={l.api} value={l.api}>
                {l.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              if (window.confirm("Reset this language to the starter code?")) {
                setCodes((prev) => ({ ...prev, [language]: STARTERS[language] }));
              }
            }}
            className="btn-ghost px-3 py-2"
          >
            Reset
          </button>

          <span className="ml-auto hidden text-xs text-slate-500 sm:inline">
            Ctrl + Enter to run
          </span>

          <button onClick={() => void submit()} disabled={submitting} className="btn-primary">
            {submitting ? "Running..." : "Run tests"}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-slate-700/60">
          <Editor
            height="100%"
            theme={theme === "light" ? "vs" : "void"}
            beforeMount={(monaco) =>
              monaco.editor.defineTheme("void", {
                base: "vs-dark",
                inherit: true,
                rules: [],
                colors: { "editor.background": "#0a0a0a", "editorGutter.background": "#0a0a0a" },
              })
            }
            language={monacoLanguage}
            value={code}
            onMount={handleMount}
            onChange={(value) => {
              lastActivityRef.current = Date.now();
              setCodes((prev) => ({ ...prev, [language]: value ?? "" }));
            }}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 12 },
            }}
          />
        </div>

        <div
          className="card scroll-thin max-h-72 min-h-24 overflow-auto p-4 text-sm"
          aria-live="polite"
        >
          {submitError ? (
            <p className="text-rose-300">
              {submitError}{" "}
              {!user && (
                <Link
                  href={`/login?next=${encodeURIComponent(`/problems/${problem.id}`)}`}
                  className="text-ink underline"
                >
                  Login
                </Link>
              )}
            </p>
          ) : !submission ? (
            <p className="text-slate-500">
              {user
                ? "Run your code against all test cases. The verdict shows up here."
                : "Login to run your code and get verdicts."}
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <VerdictBadge verdict={verdict} status={submission.status} />
                {running && (
                  <span className="text-xs text-slate-500">Judging, usually a few seconds</span>
                )}
                {submission.executionTime != null && (
                  <span className="text-xs text-slate-400">
                    Runtime: {submission.executionTime} ms
                  </span>
                )}
              </div>
              {verdict === "ACCEPTED" && (
                <p className="text-emerald-300">All test cases passed. Nice work!</p>
              )}
              {verdict && verdict !== "ACCEPTED" && (
                <p className="text-slate-400">
                  {VERDICT_HELP[verdict] ?? "Something went wrong."} Ask Keen if you are stuck.
                </p>
              )}
              {submission.status === "QUEUE_FAILED" && (
                <p className="text-slate-400">
                  The judge could not take your code. Try again in a moment.
                </p>
              )}
              {submission.status === "JUDGE_FAILED" && (
                <p className="text-slate-400">
                  The judge had a problem. This is not a mistake in your code. Try again in a moment.
                </p>
              )}
              {submission.details && <TestResults details={submission.details} />}
            </div>
          )}
        </div>
      </section>

      {/* Mentor */}
      <section className="card flex min-h-96 min-w-0 flex-col lg:min-h-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-700/60 px-4 py-3">
          <div className="mr-auto flex items-center gap-2">
            <span className="grayscale">
              <KeenAvatar />
            </span>
            <div className="leading-tight">
              <h2 className="text-sm font-semibold">Keen</h2>
              <p className="text-[11px] text-slate-500">Your mentor. Hints, not answers.</p>
            </div>
          </div>
          {(speaking || (thinking && !call)) && (
            <button type="button" onClick={stopKeen} className="btn-ghost px-2 py-0.5 text-xs">
              Stop
            </button>
          )}
          {chat.length > 0 && (
            <button
              type="button"
              onClick={clearChat}
              title="Delete this chat and start again"
              className="btn-ghost px-2 py-0.5 text-xs"
            >
              Clear
            </button>
          )}
          <div className="flex basis-full items-center gap-4">
            <label
              className="flex shrink-0 items-center gap-1.5 text-xs text-slate-400"
              title="Keen reads your code while you type and nudges you when you drift. Sends your code to the mentor."
            >
              <input
                type="checkbox"
                checked={watch}
                onChange={(e) => setWatch(e.target.checked)}
                className="accent-ink"
              />
              Watch
            </label>
            <label className="flex shrink-0 items-center gap-1.5 text-xs text-slate-400">
              <input
                type="checkbox"
                checked={speakReplies}
                onChange={(e) => {
                  setSpeakReplies(e.target.checked);
                  if (!e.target.checked && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                className="accent-ink"
              />
              Read aloud
            </label>
          </div>
        </div>

        {(speakReplies || call) && voices.length > 1 && (
          <div className="flex items-center gap-2 border-b border-slate-700/60 px-4 py-2 text-xs text-slate-400">
            Voice
            <select
              value={voiceName}
              onChange={(e) => {
                setVoiceName(e.target.value);
                voiceNameRef.current = e.target.value;
                try {
                  localStorage.setItem("voidcode:voice", e.target.value);
                } catch {
                  // Not worth bothering the student.
                }
              }}
              className="input min-w-0 flex-1 py-1 text-xs"
            >
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="scroll-thin flex-1 space-y-2 overflow-auto p-4 text-sm">
          {chat.length === 0 && (
            <div className="space-y-3">
              <p className="text-slate-400">
                Stuck? Ask below, or just pause for a bit and Keen will check in. If a grey line
                shows up in the editor, press Tab to accept it.
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => void askMentor(suggestion)}
                    disabled={thinking}
                    className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 transition hover:border-ink hover:text-ink disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {chat.map((message, index) => (
            <p
              key={index}
              className={
                message.role === "user"
                  ? "ml-8 whitespace-pre-wrap rounded-2xl rounded-br-sm bg-slate-700/70 px-3 py-2"
                  : "mr-8 whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-slate-900 px-3 py-2"
              }
            >
              {message.content}
            </p>
          ))}

          {liveReply && (
            <p className="mr-8 whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-slate-900 px-3 py-2">
              {liveReply}
            </p>
          )}

          {thinking && !liveReply && (
            <p className="mr-8 inline-flex gap-1 rounded-2xl bg-slate-900 px-3 py-2 text-slate-400">
              <span className="animate-bounce">.</span>
              <span className="animate-bounce [animation-delay:150ms]">.</span>
              <span className="animate-bounce [animation-delay:300ms]">.</span>
            </p>
          )}
          <div ref={chatEndRef} />
        </div>

        {watch && !call && !hd && (
          <div className="flex items-center gap-2 border-t border-slate-700/60 px-4 py-1.5 text-xs text-slate-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-ink" />
            Watching your code. Keen speaks up only when something looks off.
          </div>
        )}

        {(call || hd) && (
          <div className="flex items-center gap-2 border-t border-slate-700/60 px-4 py-2 text-xs text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${speaking ? "bg-amber-400" : thinking ? "bg-sky-400" : "animate-pulse bg-emerald-400"}`}
            />
            {speaking
              ? "Keen is speaking..."
              : thinking
                ? "Keen is thinking..."
                : "Listening. Talk any time, even over Keen."}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (chatInput.trim()) {
              void askMentor(chatInput.trim());
            }
          }}
          className="flex flex-wrap gap-2 border-t border-slate-700/60 p-3"
        >
          <input
            value={chatInput}
            onChange={(e) => {
              lastActivityRef.current = Date.now();
              setChatInput(e.target.value);
            }}
            placeholder="Ask for a hint..."
            maxLength={2000}
            className="input"
          />
          <button
            type="button"
            disabled={hd || hdConnecting}
            onClick={call ? endCall : startCall}
            title={call ? "End the voice call" : "Talk to Keen hands-free"}
            className={`btn-ghost px-3 ${call ? "border-rose-500 text-rose-400" : ""}`}
          >
            {call ? "End call" : "Call"}
          </button>
          <button
            type="button"
            disabled={hdConnecting || call || user?.role !== "ADMIN"}
            onClick={hd ? endHd : startHd}
            title={
              user?.role !== "ADMIN"
                ? "HD voice: admin only for now"
                : hd
                  ? "End the HD call"
                  : "Natural voice, handles interruptions properly"
            }
            className={`btn-ghost px-3 ${hd ? "border-rose-500 text-rose-400" : ""}`}
          >
            {hdConnecting ? "..." : hd ? "End HD" : "HD call"}
          </button>
          <button
            type="button"
            disabled={call || hd}
            onClick={toggleListening}
            title={listening ? "Stop listening" : "Ask with your voice"}
            aria-label={listening ? "Stop listening" : "Ask with your voice"}
            className={`btn-ghost px-3 ${listening ? "border-rose-500 text-rose-400" : ""}`}
          >
            {listening ? "Stop" : "Mic"}
          </button>
          <button
            type="submit"
            disabled={thinking || !chatInput.trim()}
            className="btn-primary ml-auto px-4"
          >
            Send
          </button>
        </form>
      </section>
    </div>
  );
}

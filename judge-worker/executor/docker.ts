import { spawn, execFile, type ChildProcess } from "child_process";
import { mkdtemp, writeFile, rm } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { randomUUID } from "crypto";
import { javascriptConfig } from "./languages/javascript";

import type { ExecutionRequest, ExecutionResult, LanguageConfig } from "../types";

const MAX_OUTPUT_SIZE = 1024 * 1024; // 1 MB combined output

function stopContainer(containerName: string): Promise<void> {
  return new Promise((resolve) => {
    execFile("docker", ["stop", "-t", "0", containerName], () => resolve());
  });
}

function inspectOOMKilled(containerName: string): Promise<boolean> {
  return new Promise((resolve) => {
    execFile(
      "docker",
      ["inspect", containerName, "--format", "{{.State.OOMKilled}}"],
      (error, stdout) => {
        if (error) {
          resolve(false);
          return;
        }

        resolve(stdout.trim() === "true");
      },
    );
  });
}

// The docker command exits with 1 or 125 when Docker itself fails, but a program can use the same
// codes. Only a container that really started has a start time.
function containerStarted(containerName: string): Promise<boolean> {
  return new Promise((resolve) => {
    execFile(
      "docker",
      ["inspect", containerName, "--format", "{{.State.StartedAt}}"],
      (error, stdout) => resolve(!error && !stdout.trim().startsWith("0001-")),
    );
  });
}

function removeContainer(containerName: string): Promise<void> {
  return new Promise((resolve) => {
    execFile("docker", ["rm", "-f", containerName], () => resolve());
  });
}

const COMPILE_TIMEOUT_MS = 20_000;
const MAX_COMPILE_OUTPUT = 8 * 1024;

// Compiles inside a throwaway container (no network, workspace writable).
// Resolves { ok: false } for a real compiler error and rejects when Docker
// itself failed, so infrastructure problems are not blamed on the user.
function compileInDocker(
  workspace: string,
  config: LanguageConfig,
): Promise<{ ok: boolean; output: string }> {
  return new Promise((resolve, reject) => {
    const containerName = `voidcode-build-${randomUUID()}`;

    // chmod so the host can delete files created by the container's root user.
    const script =
      `${config.compileCommand}; rc=$?; ` + `chmod -R a+rwX /app 2>/dev/null; exit $rc`;

    const child = spawn("docker", [
      "run",
      "--name",
      containerName,
      "--network",
      "none",
      "--cpus",
      "1",
      "--memory",
      "512m",
      "--pids-limit",
      "256",
      "--security-opt",
      "no-new-privileges",
      "--cap-drop",
      "ALL",
      "--cap-add",
      "DAC_OVERRIDE",
      "--cap-add",
      "FOWNER",
      "--tmpfs",
      "/tmp:rw,size=64m",
      "-v",
      `${workspace}:/app:rw`,
      "-w",
      "/app",
      config.image,
      "sh",
      "-c",
      script,
    ]);

    let output = "";
    let settled = false;

    const collect = (data: Buffer): void => {
      if (output.length < MAX_COMPILE_OUTPUT) {
        output += data.toString("utf8");
      }
    };

    const settle = (fn: () => void): void => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      void removeContainer(containerName).then(fn);
    };

    const timer = setTimeout(() => {
      settle(() =>
        resolve({
          ok: false,
          output: "Compilation timed out",
        }),
      );
    }, COMPILE_TIMEOUT_MS);

    child.stdout?.on("data", collect);
    child.stderr?.on("data", collect);

    child.on("error", (error: Error) => {
      settle(() => reject(error));
    });

    child.on("close", async (code: number | null) => {
      const dockerFailed = code !== 0 && !(await containerStarted(containerName));

      settle(() => {
        if (dockerFailed) {
          reject(new Error(output.trim() || "docker run failed"));
          return;
        }

        resolve({
          ok: code === 0,
          output: output.slice(0, MAX_COMPILE_OUTPUT),
        });
      });
    });
  });
}

export async function executeJavaScript(request: ExecutionRequest): Promise<ExecutionResult> {
  return executeInDocker(request, javascriptConfig);
}

export interface PreparedSubmission {
  workspace: string;
  config: LanguageConfig;
  /** Set when compilation failed; there is nothing to run then. */
  compileError?: ExecutionResult;
}

// Step 1: write the source file and compile it ONCE.
// The caller must call cleanupSubmission() when all test cases are done.
export async function prepareSubmission(
  request: ExecutionRequest,
  config: LanguageConfig,
  fileContent: string = request.sourceCode,
): Promise<PreparedSubmission> {
  const workspace = await mkdtemp(path.join(tmpdir(), "voidcode-"));

  try {
    await writeFile(path.join(workspace, config.fileName), fileContent, "utf8");

    if (config.compileCommand) {
      const compiled = await compileInDocker(workspace, config);

      if (!compiled.ok) {
        return {
          workspace,
          config,
          compileError: {
            status: "COMPILATION_ERROR",
            stdout: "",
            stderr: compiled.output,
            executionTime: 0,
          },
        };
      }
    }

    return { workspace, config };
  } catch (error) {
    await cleanupSubmission({ workspace });
    throw error;
  }
}

export async function cleanupSubmission(prepared: { workspace: string }): Promise<void> {
  await rm(prepared.workspace, { recursive: true, force: true });
}

// One-shot helper: prepare, run a single input, clean up.
export async function executeInDocker(
  request: ExecutionRequest,
  config: LanguageConfig,
  fileContent: string = request.sourceCode,
): Promise<ExecutionResult> {
  const prepared = await prepareSubmission(request, config, fileContent);

  try {
    return prepared.compileError ?? (await runPrepared(request, prepared));
  } finally {
    await cleanupSubmission(prepared);
  }
}

// Step 2: run the already prepared program with one input.
// Can be called many times (once per test case) on the same prepared submission.
export function runPrepared(
  request: ExecutionRequest,
  prepared: PreparedSubmission,
): Promise<ExecutionResult> {
  const { workspace, config } = prepared;

  const containerName = `voidcode-${randomUUID()}`;
  const memoryLimit = Math.max(request.memoryLimit, config.minMemoryMb ?? 0);

  return new Promise<ExecutionResult>((resolve, reject) => {
    const args = [
      "run",
      "--init",
      "--name",
      containerName,
      "--network",
      "none",
      "--cpus",
      "1",
      "--memory",
      `${memoryLimit}m`,
      "--pids-limit",
      String(config.pidsLimit ?? 64),
      "--security-opt",
      "no-new-privileges",
      "--cap-drop",
      "ALL",
      "--read-only",
      "--tmpfs",
      "/tmp:rw,noexec,nosuid,size=16m",
      "-v",
      `${workspace}:/app:ro`,
      "-w",
      "/app",
      "-i",
      config.image,
      // Normally the timer below stops the program. This one is for when the worker itself died:
      // an endless loop must not keep running forever. (It needs --init, process 1 cannot be killed.)
      "timeout",
      "-s",
      "KILL",
      String(Math.ceil(request.timeLimit / 1000) + 10),
      ...config.runCommand,
    ];

    const startTime = Date.now();

    let dockerProcess: ChildProcess;

    try {
      dockerProcess = spawn("docker", args);
    } catch (error) {
      reject(error);
      return;
    }

    let stdout = "";
    let stderr = "";
    let totalOutputBytes = 0;

    let finished = false;
    let outputLimitExceeded = false;
    let timeoutTriggered = false;

    const timeoutRef: {
      current: ReturnType<typeof setTimeout> | undefined;
    } = { current: undefined };

    // Docker itself failed: the caller must not blame the student's code.
    const fail = (error: Error): void => {
      if (finished) {
        return;
      }

      finished = true;
      clearTimeout(timeoutRef.current);
      void removeContainer(containerName).then(() => reject(error));
    };

    const finish = async (result: ExecutionResult): Promise<void> => {
      if (finished) {
        return;
      }

      finished = true;
      if (timeoutRef.current !== undefined) {
        clearTimeout(timeoutRef.current);
      }
      try {
        await removeContainer(containerName);
      } finally {
        // The workspace is shared by all test cases; the caller removes it.
        resolve(result);
      }
    };

    const handleOutput = (data: Buffer, stream: "stdout" | "stderr"): void => {
      if (finished || outputLimitExceeded) {
        return;
      }

      const remainingBytes = Math.max(0, MAX_OUTPUT_SIZE - totalOutputBytes);

      const acceptedBuffer = data.subarray(0, remainingBytes);
      const acceptedText = acceptedBuffer.toString("utf8");
      const acceptedBytes = Buffer.byteLength(acceptedText);

      if (stream === "stdout") {
        stdout += acceptedText;
      } else {
        stderr += acceptedText;
      }

      totalOutputBytes += acceptedBytes;

      if (data.length > remainingBytes) {
        outputLimitExceeded = true;

        void (async () => {
          await stopContainer(containerName);

          await finish({
            status: "OUTPUT_LIMIT_EXCEEDED",
            stdout,
            stderr,
            executionTime: Date.now() - startTime,
          });
        })();
      }
    };

    // Create exactly one timer.
    timeoutRef.current = setTimeout(() => {
      if (finished || outputLimitExceeded) {
        return;
      }

      timeoutTriggered = true;

      void (async () => {
        await stopContainer(containerName);

        const memoryLimitExceeded = await inspectOOMKilled(containerName);

        await finish({
          status: memoryLimitExceeded ? "MEMORY_LIMIT_EXCEEDED" : "TIME_LIMIT_EXCEEDED",
          stdout,
          stderr,
          executionTime: Date.now() - startTime,
        });
      })();
    }, request.timeLimit);

    dockerProcess.stdout?.on("data", (data: Buffer) => {
      handleOutput(data, "stdout");
    });

    dockerProcess.stderr?.on("data", (data: Buffer) => {
      handleOutput(data, "stderr");
    });

    dockerProcess.on("error", (error: Error) => {
      fail(error);
    });

    dockerProcess.on("close", (code: number | null) => {
      if (finished || outputLimitExceeded || timeoutTriggered) {
        return;
      }

      void (async () => {
        if (code !== 0 && !(await containerStarted(containerName))) {
          fail(new Error(stderr.trim() || "docker run failed"));
          return;
        }

        const memoryLimitExceeded = await inspectOOMKilled(containerName);

        if (finished) {
          return;
        }

        const executionTime = Date.now() - startTime;

        // The JVM / Python report heap exhaustion themselves (exit 1)
        // before the container is OOM-killed.
        const reportedOutOfMemory =
          code !== 0 && /OutOfMemoryError|MemoryError|bad_alloc/.test(stderr);

        if (memoryLimitExceeded || reportedOutOfMemory) {
          await finish({
            status: "MEMORY_LIMIT_EXCEEDED",
            stdout,
            stderr,
            executionTime,
          });
          return;
        }

        if (code === 0) {
          await finish({
            status: "SUCCESS",
            stdout,
            stderr,
            executionTime,
          });
          return;
        }

        await finish({
          status: "RUNTIME_ERROR",
          stdout,
          stderr,
          executionTime,
        });
      })();
    });

    dockerProcess.stdin?.on("error", () => {});
    dockerProcess.stdin?.end(request.input);
  });
}

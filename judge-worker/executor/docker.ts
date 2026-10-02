import { spawn, execFile } from "child_process";
import { mkdtemp, writeFile, rm } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { randomUUID } from "crypto";

import type { ExecutionRequest, ExecutionResult } from "../types";

function stopContainer(containerName: string): Promise<void> {
  return new Promise((resolve) => {
    execFile(
      "docker",
      ["stop", "-t", "0", containerName],
      () => resolve(),
    );
  });
}

export async function executeJavaScript(
  request: ExecutionRequest,
): Promise<ExecutionResult> {
  const workspace = await mkdtemp(
    path.join(tmpdir(), "voidcode-"),
  );

  const containerName = `voidcode-${randomUUID()}`;

  const sourceFile = path.join(workspace, "main.js");

  await writeFile(sourceFile, request.sourceCode, "utf8");

  return new Promise((resolve) => {
    const args = [
      "run",
      "--rm",

      "--name",
      containerName,

      // No network access
      "--network",
      "none",

      // CPU / memory limits
      "--cpus",
      "1",
      "--memory",
      `${request.memoryLimit}m`,

      // Limit number of processes
      "--pids-limit",
      "64",

      // Don't allow privilege escalation
      "--security-opt",
      "no-new-privileges",

      // Remove Linux capabilities
      "--cap-drop",
      "ALL",

      // Read-only filesystem
      "--read-only",

      // Temporary writable /tmp
      "--tmpfs",
      "/tmp:rw,noexec,nosuid,size=16m",

      // Mount source code as read-only
      "-v",
      `${workspace}:/app:ro`,

      "-w",
      "/app",

      // Interactive stdin
      "-i",

      "node:22-alpine",

      "node",
      "main.js",
    ];

    const startTime = Date.now();

    const dockerProcess = spawn("docker", args);

    const MAX_OUTPUT_SIZE = 1024 * 1024; // 1 MB

    let stdout = "";
    let stderr = "";
    let finished = false;
    let outputLimitExceeded = false;

    const finish = async (result: ExecutionResult) => {
      if (finished) {
        return;
      }

      finished = true;

      clearTimeout(timeout);

      await rm(workspace, {
        recursive: true,
        force: true,
      });

      resolve(result);
    };

    const timeout = setTimeout(async () => {
      if (finished) {
        return;
      }

      await stopContainer(containerName);

      await finish({
        status: "TIME_LIMIT_EXCEEDED",
        stdout,
        stderr,
        executionTime: Date.now() - startTime,
      });
    }, request.timeLimit);

    dockerProcess.stdout.on("data", async (data) => {
      if (finished || outputLimitExceeded) {
        return;
      }

      const chunk = data.toString();

      if (Buffer.byteLength(stdout) + Buffer.byteLength(chunk) > MAX_OUTPUT_SIZE) {
        outputLimitExceeded = true;

        stdout += chunk.slice(
          0,
          MAX_OUTPUT_SIZE - Buffer.byteLength(stdout),
        );

        await stopContainer(containerName);

        await finish({
          status: "OUTPUT_LIMIT_EXCEEDED",
          stdout,
          stderr,
          executionTime: Date.now() - startTime,
        });

        return;
      }

      stdout += chunk;
    });

    dockerProcess.stderr.on("data", async (data) => {
      if (finished || outputLimitExceeded) {
        return;
      }

      const chunk = data.toString();

      if (Buffer.byteLength(stderr) + Buffer.byteLength(chunk) > MAX_OUTPUT_SIZE) {
        outputLimitExceeded = true;

        stderr += chunk.slice(
          0,
          MAX_OUTPUT_SIZE - Buffer.byteLength(stderr),
        );

        await stopContainer(containerName);

        await finish({
          status: "OUTPUT_LIMIT_EXCEEDED",
          stdout,
          stderr,
          executionTime: Date.now() - startTime,
        });

        return;
      }

      stderr += chunk;
    });

    dockerProcess.on("error", async (error) => {
      await finish({
        status: "RUNTIME_ERROR",
        stdout,
        stderr: error.message,
        executionTime: Date.now() - startTime,
      });
    });

    dockerProcess.on("close", async (code) => {
      if (finished) {
        return;
      }

      const executionTime = Date.now() - startTime;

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
    });

    // Send input to the container's stdin.
    dockerProcess.stdin.write(request.input);
    dockerProcess.stdin.end();
  });
}
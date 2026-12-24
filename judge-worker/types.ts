export interface ExecutionRequest {
  language: string;
  sourceCode: string;
  input: string;
  timeLimit: number;
  memoryLimit: number;
}

export interface LanguageConfig {
  image: string;
  fileName: string;
  /** Shell command run once before execution (Java, C++). Non-zero exit = COMPILATION_ERROR. */
  compileCommand?: string;
  runCommand: readonly string[];
  /** Lower bound for the container memory limit in MB (the JVM needs more than 128). */
  minMemoryMb?: number;
  pidsLimit?: number;
}

export interface ExecutionResult {
  status:
    | "SUCCESS"
    | "TIME_LIMIT_EXCEEDED"
    | "RUNTIME_ERROR"
    | "COMPILATION_ERROR"
    | "MEMORY_LIMIT_EXCEEDED"
    | "OUTPUT_LIMIT_EXCEEDED";

  stdout: string;
  stderr: string;
  executionTime: number;
}

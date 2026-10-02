export interface ExecutionRequest {
  language: string;
  sourceCode: string;
  input: string;
  timeLimit: number;
  memoryLimit: number;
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
import type { LanguageConfig } from "../../types";

// Plain stdin/stdout program. The class must be `public class Main`.
// -Xmx stays below the container limit so a Java heap overflow is reported
// as OutOfMemoryError (-> MEMORY_LIMIT_EXCEEDED) instead of a container kill.
export const javaConfig: LanguageConfig = {
  image: "eclipse-temurin:21-jdk-alpine",
  fileName: "Main.java",
  compileCommand: "javac Main.java",
  runCommand: ["java", "-XX:+UseSerialGC", "-XX:-UsePerfData", "-Xmx96m", "-cp", "/app", "Main"],
  minMemoryMb: 256,
  pidsLimit: 128,
};

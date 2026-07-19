// Captures the most recent unhandled error so the SSR handler can log a real
// stack trace even when h3 swallows the throw into a generic 500 body.
// Importing this module for its side effects installs the process hooks once.

let lastCapturedError: unknown;

export function captureError(error: unknown): void {
  lastCapturedError = error;
}

export function consumeLastCapturedError(): unknown {
  const error = lastCapturedError;
  lastCapturedError = undefined;
  return error;
}

// Install global hooks a single time (server runtime only).
const globalScope = globalThis as typeof globalThis & {
  __carbonosErrorCaptureInstalled?: boolean;
  process?: NodeJS.Process;
};

if (!globalScope.__carbonosErrorCaptureInstalled) {
  globalScope.__carbonosErrorCaptureInstalled = true;
  const proc = globalScope.process;
  if (proc && typeof proc.on === "function") {
    proc.on("uncaughtException", captureError);
    proc.on("unhandledRejection", captureError);
  }
}

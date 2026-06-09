import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";

const scriptPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../python/model_server.py");
const pythonCmd = process.env.PYTHON || "python";

type PendingRequest = {
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
};

let serverProcess: ChildProcessWithoutNullStreams | undefined;
let startupPromise: Promise<void> | undefined;
let pendingRequests = new Map<string, PendingRequest>();
let lastRequestId = 0;

function getNextId() {
  lastRequestId += 1;
  return String(lastRequestId);
}

function startServerProcess() {
  if (startupPromise) return startupPromise;

  startupPromise = new Promise((resolve, reject) => {
    try {
      serverProcess = spawn(pythonCmd, ["-u", scriptPath], {
        stdio: ["pipe", "pipe", "pipe"],
      });
    } catch (error) {
      reject(new Error(`Failed to start Python process: ${error}`));
      return;
    }

    if (!serverProcess.stdout || !serverProcess.stderr || !serverProcess.stdin) {
      reject(new Error("Python process did not initialize standard IO streams."));
      return;
    }

    const stdoutReader = createInterface({ input: serverProcess.stdout });

    stdoutReader.on("line", (line) => {
      try {
        const message = JSON.parse(line);
        const requestId = message.id;
        if (message.status === "ready" && requestId === "startup") {
          resolve();
          return;
        }
        if (!requestId) {
          console.warn("Python model server sent a message without id", message);
          return;
        }
        const pending = pendingRequests.get(requestId);
        if (!pending) {
          return;
        }
        pendingRequests.delete(requestId);
        if (message.error) {
          pending.reject(new Error(message.error));
        } else {
          pending.resolve(message.result);
        }
      } catch (error) {
        console.error("Failed to parse Python server response", line, error);
      }
    });

    serverProcess.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      console.error("Python model server stderr:", text.trim());
    });

    serverProcess.on("exit", (code, signal) => {
      const err = new Error(`Python model server exited with code=${code} signal=${signal}`);
      pendingRequests.forEach((pending) => pending.reject(err));
      pendingRequests.clear();
      startupPromise = undefined;
      serverProcess = undefined;
    });

    serverProcess.on("error", (error) => {
      reject(new Error(`Python model server error: ${error}`));
      serverProcess = undefined;
      startupPromise = undefined;
    });
  });

  return startupPromise;
}

function sendCommand(command: string, payload: Record<string, any>): Promise<any> {
  if (!serverProcess || !serverProcess.stdin) {
    return Promise.reject(new Error("Python model server process is not running."));
  }

  const id = getNextId();
  const message = { id, command, payload };
  return new Promise((resolve, reject) => {
    pendingRequests.set(id, { resolve, reject });
    serverProcess!.stdin.write(JSON.stringify(message) + "\n", (error) => {
      if (error) {
        pendingRequests.delete(id);
        reject(error);
      }
    });
  });
}

async function ensureServer() {
  if (!startupPromise) {
    startupPromise = startServerProcess();
  }
  return startupPromise;
}

export async function getCropOptionsFromPython() {
  await ensureServer();
  return await sendCommand("getCropOptions", {});
}

export async function getPredictionFromPython(data: Record<string, any>) {
  await ensureServer();
  return await sendCommand("predict", data);
}

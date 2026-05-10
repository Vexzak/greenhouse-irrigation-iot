import { spawn } from "node:child_process";
import http from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import process from "node:process";

function getDefaultOpenUrl() {
  // Vite config uses port 3000 by default. We keep it simple and open that URL.
  const port = process.env.PORT ? Number(process.env.PORT) : 3000;
  return `http://localhost:${port}/`;
}

function isWindows() {
  return process.platform === "win32";
}

function openUrl(url) {

  // Windows: use `start` via cmd.exe so default browser is used.
  // macOS/Linux: use `open`/`xdg-open`.
  if (isWindows()) {
    // Use a minimal cmd invocation; empty title argument required for `start`.
    // Use `start` through cmd; wrap URL in quotes to avoid spawn issues with special chars.
    spawn("cmd.exe", ["/c", "start", "\"\"", `"${url}"`], {
      detached: true,
      stdio: "ignore",
    }).unref();
    return;
  }

  const opener = process.platform === "darwin" ? "open" : "xdg-open";
  spawn(opener, [url], { detached: true, stdio: "ignore" }).unref();
}

async function waitForServer(url, timeoutMs = 20_000) {
  const { hostname, port, pathname } = new URL(url);
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const ok = await new Promise((resolve) => {
      const req = http.request(
        {
          method: "GET",
          hostname,
          port,
          path: pathname || "/",
          timeout: 2000,
        },
        (res) => {
          resolve(true);
          res.resume();
        }
      );
      req.on("error", () => resolve(false));
      req.on("timeout", () => {
        req.destroy();
        resolve(false);
      });
      req.end();
    });

    if (ok) return true;
    await sleep(300);
  }

  return false;
}

const args = process.argv.slice(2);
// Pass through args to vite.
// Default to --host so vite is reachable from the machine.
const viteArgs = args.length ? args : ["--host"];

const urlToOpen = process.env.OPEN_URL || getDefaultOpenUrl();

// Start Vite.
// On some Windows setups, spawning node_modules/.bin can fail (e.g. spawn EINVAL).
// If direct spawn fails, fall back to `cmd.exe /c start` to let Windows launch it.
const viteBin = process.platform === "win32" ? "node_modules\\.bin\\vite.cmd" : "node_modules/.bin/vite";

const projectRoot = process.cwd();
let viteChild;

try {
  viteChild = spawn(viteBin, viteArgs, {
    cwd: projectRoot,
    stdio: "inherit",
    env: process.env,
    shell: false,
  });
} catch {
  if (process.platform === "win32") {
    // Fire-and-forget via cmd. Then we still wait for the server and open the browser.
    spawn(
      "cmd.exe",
      [
        "/c",
        "start",
        "\"\"",
        "node_modules\\.bin\\vite.cmd",
        ...viteArgs,
      ],
      { detached: true, stdio: "ignore" }
    ).unref();
  } else {
    // Re-throw on non-Windows.
    throw new Error("Failed to spawn vite");
  }
}

// Open browser once server is reachable
const opened = await waitForServer(urlToOpen);
if (opened) {
  openUrl(urlToOpen);
}


if (viteChild) {
  viteChild.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}


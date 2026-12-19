import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUTPUT_DIR = path.resolve("public/images/features");
const PORT = 9222;

const PAGES = [
  { url: "http://127.0.0.1:5173/admin/leads", file: "sales-pipeline.png" },
  { url: "http://127.0.0.1:5173/admin/inbox", file: "service-inquiries.png" },
  { url: "http://127.0.0.1:5173/admin/campaigns", file: "marketing-attribution.png" },
  { url: "http://127.0.0.1:5173/admin/web-to-lead", file: "web-to-lead-setup.png" },
  { url: "http://127.0.0.1:5173/admin/deals", file: "deals-forecasting.png" },
  { url: "http://127.0.0.1:5173/admin/contacts", file: "customer-360.png" },
  { url: "http://127.0.0.1:5173/features/sales-pipeline", file: "feature-page-sales-preview.png" },
];

async function getAdminToken() {
  const res = await fetch("http://127.0.0.1:8000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@example.com",
      password: "change-this-password",
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to login: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.token;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else resolve(msg.result);
        }
      } catch (err) {
        console.error("CDP parse error:", err);
      }
    };
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`Timeout waiting for CDP ${method} (id=${id})`));
        }
      }, 15000);

      this.pending.set(id, {
        resolve: (val) => { clearTimeout(timer); resolve(val); },
        reject: (err) => { clearTimeout(timer); reject(err); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  console.log("[1/4] Fetching admin session token...");
  const token = await getAdminToken();
  console.log("[OK] Token obtained.");

  const tempUserDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "chrome-cdp-"));
  console.log(`[2/4] Launching headless Chrome with port ${PORT}...`);

  const chromeProc = spawn(CHROME_PATH, [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${tempUserDataDir}`,
    "--window-size=1440,900",
    "--hide-scrollbars",
    "--disable-extensions",
    "--disable-background-networking",
    "--run-all-compositor-stages-before-draw",
    "about:blank",
  ], { stdio: "ignore" });

  try {
    let target = null;
    for (let i = 0; i < 30; i++) {
      await sleep(300);
      try {
        const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
        const list = await res.json();
        // Crucial: Must be a regular browser page, NOT extension background page!
        const found = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (found) {
          target = found;
          break;
        }
      } catch {
        // keep polling
      }
    }

    if (!target) {
      throw new Error("Could not find a valid page target on Chrome CDP endpoint.");
    }

    console.log(`[3/4] Connecting to WebSocket: ${target.webSocketDebuggerUrl}`);
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    const cdp = new CdpClient(ws);
    await cdp.send("Page.enable");
    await cdp.send("DOM.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false,
    });

    // Injected on new document
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `localStorage.setItem('admin_token', ${JSON.stringify(token)});`,
    });

    console.log("[4/4] Capturing screenshots...");
    for (const item of PAGES) {
      console.log(` -> Navigating to ${item.url}...`);
      await cdp.send("Page.navigate", { url: item.url });
      
      // Wait for React to render and API data to populate
      await sleep(3000);

      const shotResult = await cdp.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: false,
      });

      const buffer = Buffer.from(shotResult.data, "base64");
      const outPath = path.join(OUTPUT_DIR, item.file);
      fs.writeFileSync(outPath, buffer);
      console.log(`    [Saved] ${item.file} (${Math.round(buffer.length / 1024)} KB)`);
    }

    ws.close();
    console.log("\n[SUCCESS] All screenshots captured successfully!");
  } finally {
    try {
      chromeProc.kill();
    } catch {
      // ignore
    }
    try {
      fs.rmSync(tempUserDataDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

main().catch((err) => {
  console.error("Capture failed:", err);
  process.exit(1);
});

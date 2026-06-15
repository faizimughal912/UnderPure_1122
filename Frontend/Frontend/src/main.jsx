// src/main.jsx
import { createRoot } from "react-dom/client";
import App from "./app/App.jsx"; // Updated extension
import "./styles/index.css";

// ===== GLOBAL STALE CHUNK RECOVERY =====
// Catches chunk-load failures from ANY source (lucide icons, auto-split deps, etc.)
// and performs a single cache-busting reload to pull the fresh index.html + assets.
(function installChunkErrorRecovery() {
  const RELOAD_KEY = "__chunk_reload_ts";
  const COOLDOWN_MS = 15000; // prevent infinite reload loops

  function isChunkError(msg) {
    return (
      msg.includes("Failed to fetch dynamically imported module") ||
      msg.includes("Failed to load module script") ||
      msg.includes("MIME type") ||
      msg.includes("Loading chunk") ||
      msg.includes("Loading CSS chunk")
    );
  }

  function tryReload() {
    try {
      const last = sessionStorage.getItem(RELOAD_KEY);
      const now = Date.now();
      if (!last || now - parseInt(last, 10) > COOLDOWN_MS) {
        sessionStorage.setItem(RELOAD_KEY, now.toString());
        window.location.reload();
        return true;
      }
    } catch (e) { /* sessionStorage unavailable */ }
    return false;
  }

  window.addEventListener("error", (event) => {
    const msg = String(event.message || event.error || "");
    if (isChunkError(msg)) {
      event.preventDefault();
      tryReload();
    }
  });

  window.addEventListener("unhandledrejection", (event) => {
    const msg = String(event.reason?.message || event.reason || "");
    if (isChunkError(msg)) {
      event.preventDefault();
      tryReload();
    }
  });
})();

const rootElement = document.getElementById("root");

if (rootElement) {
  createRoot(rootElement).render(<App />);
} else {
  console.error("Failed to find the root element.");
}
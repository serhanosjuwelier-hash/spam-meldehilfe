const infoEl = document.getElementById("info");
const rowsEl = document.getElementById("rows");
const stopBtn = document.getElementById("stop");
const againBtn = document.getElementById("again");
const copyBtn = document.getElementById("copy");
const clearBtn = document.getElementById("clear");

let currentSession = null;

function statusClass(status) {
  if (!status) return "";
  if (status.includes("GEFUNDEN") || status.includes("GEKLICKT")) return "ok";
  if (status.includes("Fehler") || status === "Gestoppt") return "err";
  if (status.includes("Läuft") || status.includes("geprüft") || status.includes("geöffnet")) return "run";
  return "";
}

function renderSession(session) {
  currentSession = session;
  if (!session) {
    infoEl.textContent = "Keine Sitzung geladen.";
    rowsEl.innerHTML = "";
    return;
  }

  const { target, keyword, tabCount, pagesPerTab, results, running } = session;
  infoEl.innerHTML = `
    <strong>Ziel:</strong> ${target}<br>
    <strong>Suchbegriff:</strong> ${keyword}<br>
    <strong>Tabs:</strong> ${tabCount} | <strong>Seiten/Tab:</strong> ${pagesPerTab} | <strong>Status:</strong> ${running ? "🟢 Läuft" : "🔴 Fertig"}
  `;

  rowsEl.innerHTML = results.map((r, i) => {
    const pct = pagesPerTab ? Math.round((r.pagesChecked / pagesPerTab) * 100) : 0;
    return `
      <tr>
        <td>${r.tabNumber}</td>
        <td>
          ${r.pagesChecked}/${pagesPerTab}
          <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
        </td>
        <td>${r.found ? "✅ Ja" : (r.clicked ? "✅ Geklickt" : "❌ Nein")}</td>
        <td class="url">${r.foundUrl || "-"}</td>
        <td>${r.foundPosition ? `Platz ${r.foundPosition}` : "-"}</td>
        <td>${r.foundPage ? `Seite ${r.foundPage}` : "-"}</td>
        <td class="small">${r.matchType || "-"}${r.foundTitle ? `<br>${r.foundTitle}` : ""}</td>
        <td class="${statusClass(r.status)}">${r.status}${r.error ? `<br><span class="small">Fehler: ${r.error}</span>` : ""}</td>
      </tr>
    `;
  }).join("");
}

async function loadSession() {
  const x = await chrome.storage.local.get(["finderSession"]);
  renderSession(x.finderSession);
}

async function poll() {
  await loadSession();
  if (currentSession?.running) {
    setTimeout(poll, 1000);
  }
}

stopBtn.onclick = async () => {
  await chrome.runtime.sendMessage({ type: "stopSearch" });
  await loadSession();
};

againBtn.onclick = async () => {
  await chrome.runtime.sendMessage({ type: "repeatLastSearch" });
  window.close();
};

copyBtn.onclick = async () => {
  if (!currentSession?.results) return;
  const urls = currentSession.results
    .filter(r => r.foundUrl)
    .map(r => r.foundUrl)
    .join("\n");
  if (urls) {
    await navigator.clipboard.writeText(urls);
    copyBtn.textContent = "Kopiert!";
    setTimeout(() => copyBtn.textContent = "Gefundene URLs kopieren", 1500);
  }
};

clearBtn.onclick = async () => {
  await chrome.runtime.sendMessage({ type: "clearSearch" });
  await loadSession();
};

poll();
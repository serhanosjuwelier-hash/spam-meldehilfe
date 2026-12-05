const targetEl = document.getElementById("target");
const keywordEl = document.getElementById("keyword");
const tabsEl = document.getElementById("tabs");
const pagesEl = document.getElementById("pages");
const humanLevelEl = document.getElementById("humanLevel");
const handleCookieBannerEl = document.getElementById("handleCookieBanner");
const randomUserAgentEl = document.getElementById("randomUserAgent");
const simulateReadingEl = document.getElementById("simulateReading");
const clickFoundResultEl = document.getElementById("clickFoundResult");
const postVisitScrollEl = document.getElementById("postVisitScroll");
const postClickEnabledEl = document.getElementById("postClickEnabled");
const postClickTextEl = document.getElementById("postClickText");
const statusEl = document.getElementById("status");

const STORAGE_KEY = "googleUrlFinderHumanSettings";

function values() {
  return {
    target: targetEl.value.trim(),
    keyword: keywordEl.value.trim(),
    tabCount: Math.max(1, Math.min(50, Number(tabsEl.value) || 3)),
    pagesPerTab: Math.max(1, Math.min(10, Number(pagesEl.value) || 3)),
    humanLevel: humanLevelEl.value,
    handleCookieBanner: handleCookieBannerEl.checked,
    randomUserAgent: randomUserAgentEl.checked,
    simulateReading: simulateReadingEl.checked,
    clickFoundResult: clickFoundResultEl.checked,
    postVisitScroll: postVisitScrollEl.checked,
    postClickEnabled: postClickEnabledEl.checked,
    postClickText: postClickTextEl.value.trim()
  };
}

async function saveSettings() {
  await chrome.storage.local.set({ [STORAGE_KEY]: values() });
}

async function loadSettings() {
  const x = await chrome.storage.local.get([STORAGE_KEY]);
  const s = x[STORAGE_KEY];
  if (!s) return;

  targetEl.value = s.target || "";
  keywordEl.value = s.keyword || "";
  tabsEl.value = s.tabCount || 3;
  pagesEl.value = s.pagesPerTab || 3;
  humanLevelEl.value = s.humanLevel || "medium";
  handleCookieBannerEl.checked = s.handleCookieBanner !== false;
  randomUserAgentEl.checked = s.randomUserAgent !== false;
  simulateReadingEl.checked = s.simulateReading !== false;
  clickFoundResultEl.checked = s.clickFoundResult !== false;
  postVisitScrollEl.checked = s.postVisitScroll !== false;
  postClickEnabledEl.checked = s.postClickEnabled === true;
  postClickTextEl.value = s.postClickText || "";
}

[targetEl, keywordEl, tabsEl, pagesEl, humanLevelEl, handleCookieBannerEl, randomUserAgentEl, simulateReadingEl, clickFoundResultEl, postVisitScrollEl, postClickEnabledEl, postClickTextEl].forEach(el => {
  el.addEventListener("input", () => {
    saveSettings().catch(() => {});
  });
  el.addEventListener("change", () => {
    saveSettings().catch(() => {});
  });
});

async function startSearch() {
  const v = values();

  if (!v.target) {
    statusEl.textContent = "Bitte Ziel-URL oder Domain eingeben.";
    return;
  }

  if (!v.keyword) {
    statusEl.textContent = "Bitte einen Suchbegriff eingeben.";
    return;
  }

  await saveSettings();

  const response = await chrome.runtime.sendMessage({
    type: "startSearch",
    ...v
  });

  statusEl.textContent = response?.ok
    ? `${v.tabCount} Google-Tabs werden menschlich geöffnet...`
    : (response?.error || "Start fehlgeschlagen.");

  if (response?.ok) window.close();
}

document.getElementById("start").onclick = startSearch;

document.getElementById("again").onclick = async () => {
  await startSearch();
};

document.getElementById("stop").onclick = async () => {
  const response = await chrome.runtime.sendMessage({ type: "stopSearch" });
  statusEl.textContent = response?.ok ? "Gestoppt." : "Stopp fehlgeschlagen.";
};

document.getElementById("clear").onclick = async () => {
  targetEl.value = "";
  keywordEl.value = "";
  tabsEl.value = 3;
  pagesEl.value = 3;
  humanLevelEl.value = "medium";
  handleCookieBannerEl.checked = true;
  randomUserAgentEl.checked = true;
  simulateReadingEl.checked = true;
  clickFoundResultEl.checked = true;
  postVisitScrollEl.checked = true;
  postClickEnabledEl.checked = false;
  postClickTextEl.value = "";
  await chrome.storage.local.remove([STORAGE_KEY, "finderSession"]);
  statusEl.textContent = "Eingaben gelöscht.";
};

loadSettings();
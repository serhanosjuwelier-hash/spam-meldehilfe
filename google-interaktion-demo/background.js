const STATE_KEY = 'googleInteractionDemoState';
const NEXT_RUN_ALARM = 'google-interaction-demo-next-run';
const MIN_INTERVAL_SECONDS = 10;
const MAX_RUNS = 200;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function getState() {
  const stored = await chrome.storage.local.get(STATE_KEY);
  return stored[STATE_KEY] || null;
}

async function setState(state) {
  const next = { ...state, updatedAt: Date.now() };
  await chrome.storage.local.set({ [STATE_KEY]: next });
  return next;
}

async function updateState(patch) {
  const state = (await getState()) || {};
  return setState({ ...state, ...patch });
}

function isGoogleHome(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname === 'www.google.com' && parsed.pathname !== '/search';
  } catch {
    return false;
  }
}

function isGoogleSearch(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname === 'www.google.com' && parsed.pathname === '/search';
  } catch {
    return false;
  }
}

// A content script registered at document_idle can become available just after
// tabs.onUpdated reports "complete". Retry instead of failing on the first race.
async function sendToTabWhenReady(tabId, message, attempts = 20, intervalMs = 350) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const state = await getState();
    if (!state || state.tabId !== tabId || !['running', 'paused'].includes(state.status)) {
      return false;
    }
    try {
      await chrome.tabs.sendMessage(tabId, message);
      return true;
    } catch (error) {
      lastError = error;
      await wait(intervalMs);
    }
  }
  console.warn('Content-Script nach mehreren Versuchen nicht erreichbar:', lastError);
  return false;
}

async function failRun(message) {
  await chrome.alarms.clear(NEXT_RUN_ALARM);
  await updateState({ status: 'error', message });
}

async function handleLoadedTab(tabId, url) {
  let state = await getState();
  if (!state || state.tabId !== tabId || state.status !== 'running') return;

  // Google homepage: start the visible demo only once for this run.
  if (state.stage === 'home' && isGoogleHome(url)) {
    state = await updateState({
      stage: 'typing',
      message: `Durchlauf ${state.completedRuns + 1} von ${state.totalRuns}: Google ist geöffnet – Suchfeld wird vorbereitet.`
    });
    const delivered = await sendToTabWhenReady(tabId, { action: 'startSearch', term: state.term });
    if (!delivered) {
      await failRun('Das Google-Skript wurde nicht geladen. Bitte unter chrome://extensions die Erweiterung neu laden und erneut versuchen.');
    }
    return;
  }

  // Results page: allow a short retry window for the new document's content script.
  if (state.stage === 'waiting-results' && isGoogleSearch(url)) {
    state = await updateState({
      stage: 'scrolling',
      message: `Durchlauf ${state.completedRuns + 1} von ${state.totalRuns}: Suchergebnisse sind geladen – Demo-Scroll startet.`
    });
    const delivered = await sendToTabWhenReady(tabId, { action: 'scrollResults', clickLink: state.clickLink });
    if (!delivered) {
      await failRun('Die Ergebnisseite wurde geöffnet, aber das Google-Skript konnte dort nicht starten. Bitte die Erweiterung neu laden.');
    }
    return;
  }

  // Recovery path: if Google navigated to /search before the submitted-state
  // message was committed, recognize the results page instead of waiting forever.
  if (state.stage === 'typing' && isGoogleSearch(url)) {
    state = await updateState({
      stage: 'scrolling',
      message: `Durchlauf ${state.completedRuns + 1} von ${state.totalRuns}: Ergebnisseite erkannt – Demo-Scroll startet.`
    });
    const delivered = await sendToTabWhenReady(tabId, { action: 'scrollResults', clickLink: state.clickLink });
    if (!delivered) await failRun('Die Ergebnisseite wurde erkannt, aber das Scroll-Skript konnte nicht starten.');
  }
}

async function scheduleNextRun(state) {
  const nextRunAt = Number(state.nextRunAt) || (Date.now() + state.intervalSeconds * 1000);
  const delayMs = Math.max(MIN_INTERVAL_SECONDS * 1000, nextRunAt - Date.now());
  await chrome.alarms.create(NEXT_RUN_ALARM, { when: Date.now() + delayMs });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    void handleLoadedTab(tabId, tab.url).catch(error => {
      console.error('Fehler beim Seitenwechsel:', error);
      void failRun(`Fehler beim Seitenwechsel: ${error.message}`);
    });
  }
});

chrome.tabs.onRemoved.addListener(tabId => {
  void (async () => {
    const state = await getState();
    if (state && state.tabId === tabId && ['running', 'paused'].includes(state.status)) {
      await failRun('Der Google-Tab wurde geschlossen. Die Demo wurde beendet.');
    }
  })();
});

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name !== NEXT_RUN_ALARM) return;
  void (async () => {
    const state = await getState();
    if (!state || state.status !== 'running' || state.stage !== 'waiting-next') return;

    const tab = await chrome.tabs.get(state.tabId).catch(() => null);
    if (!tab) {
      await failRun('Der Google-Tab ist nicht mehr vorhanden. Die Demo wurde beendet.');
      return;
    }

    await updateState({
      stage: 'home',
      nextRunAt: null,
      message: `Pause beendet – Durchlauf ${state.completedRuns + 1} von ${state.totalRuns} startet.`
    });
    await chrome.tabs.update(state.tabId, { url: 'https://www.google.com/' });
  })().catch(async error => {
    await failRun(`Nächster Durchlauf fehlgeschlagen: ${error.message}`);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (message.type === 'popup:start') {
      const term = String(message.term || '').trim();
      if (!term) throw new Error('Bitte einen Suchbegriff eingeben.');
      if (term.length > 120) throw new Error('Bitte höchstens 120 Zeichen eingeben.');

      const totalRuns = Math.max(1, Math.min(MAX_RUNS, Number.parseInt(message.totalRuns, 10) || 1));
      const requestedInterval = Number.parseInt(message.intervalSeconds, 10) || 30;
      const intervalSeconds = Math.max(MIN_INTERVAL_SECONDS, Math.min(3600, requestedInterval));
      const clickLink = String(message.clickLink || '').trim().slice(0, 200);

      await chrome.alarms.clear(NEXT_RUN_ALARM);
      const tab = await chrome.tabs.create({ url: 'https://www.google.com/', active: true });
      const state = await setState({
        status: 'running', stage: 'home', term, totalRuns, intervalSeconds, clickLink,
        completedRuns: 0, tabId: tab.id, nextRunAt: null,
        message: `Google wird geöffnet: 0 von ${totalRuns} Durchläufen abgeschlossen.`,
        startedAt: Date.now()
      });
      sendResponse({ ok: true, state });
      // Cover the rare case where the first onUpdated/complete event fired
      // before the state was stored.
      const currentTab = await chrome.tabs.get(tab.id).catch(() => null);
      if (currentTab?.status === 'complete' && currentTab.url) {
        void handleLoadedTab(currentTab.id, currentTab.url).catch(error => {
          void failRun(`Google konnte nicht gestartet werden: ${error.message}`);
        });
      }
      return;
    }

    if (message.type === 'popup:pause' || message.type === 'popup:resume' || message.type === 'popup:stop') {
      const state = await getState();
      if (!state) throw new Error('Es läuft noch keine Demo.');

      if (message.type === 'popup:pause') {
        const next = await updateState({ status: 'paused', message: state.stage === 'waiting-next' ? 'Pausiert – der nächste Durchlauf wartet.' : 'Pausiert.' });
        await chrome.alarms.clear(NEXT_RUN_ALARM);
        try { await chrome.tabs.sendMessage(state.tabId, { action: 'pause' }); } catch { /* Tab lädt möglicherweise gerade */ }
        sendResponse({ ok: true, state: next });
        return;
      }

      if (message.type === 'popup:resume') {
        const next = await updateState({ status: 'running', message: 'Demo wird fortgesetzt.' });
        try { await chrome.tabs.sendMessage(state.tabId, { action: 'resume' }); } catch { /* Seite kann gerade laden */ }
        if (state.stage === 'waiting-next') {
          await scheduleNextRun(state);
          const resumed = await updateState({ message: 'Fortgesetzt – nächster Durchlauf folgt nach der eingestellten Pause.' });
          sendResponse({ ok: true, state: resumed });
          return;
        }
        const tab = await chrome.tabs.get(state.tabId).catch(() => null);
        if (tab?.status === 'complete' && tab.url) void handleLoadedTab(tab.id, tab.url);
        sendResponse({ ok: true, state: next });
        return;
      }

      await chrome.alarms.clear(NEXT_RUN_ALARM);
      const next = await updateState({ status: 'stopped', nextRunAt: null, message: `Gestoppt. ${state.completedRuns || 0} von ${state.totalRuns || 1} Durchläufen abgeschlossen.` });
      try { await chrome.tabs.sendMessage(state.tabId, { action: 'stop' }); } catch { /* Tab kann gerade navigieren */ }
      sendResponse({ ok: true, state: next });
      return;
    }

    if (message.type === 'demo:submitted') {
      const state = await getState();
      if (state && sender.tab?.id === state.tabId && ['running', 'paused'].includes(state.status)) {
        await updateState({ stage: 'waiting-results', message: `Suchbegriff für Durchlauf ${(state.completedRuns || 0) + 1} eingegeben – Google öffnet die Ergebnisse.` });
      }
      sendResponse({ ok: true });
      return;
    }

    if (message.type === 'demo:finished') {
      const state = await getState();
      if (state && sender.tab?.id === state.tabId && ['running', 'paused'].includes(state.status)) {
        const completedRuns = Math.min(state.totalRuns, (state.completedRuns || 0) + 1);
        if (completedRuns >= state.totalRuns) {
          const done = await updateState({ status: 'complete', stage: 'complete', completedRuns, nextRunAt: null, message: `Fertig: ${completedRuns} von ${state.totalRuns} Google-Durchläufen abgeschlossen.` });
          await chrome.alarms.clear(NEXT_RUN_ALARM);
          sendResponse({ ok: true, state: done });
          return;
        }

        const nextRunAt = Date.now() + state.intervalSeconds * 1000;
        const waiting = await updateState({
          status: state.status, stage: 'waiting-next', completedRuns, nextRunAt,
          message: `Durchlauf ${completedRuns} von ${state.totalRuns} abgeschlossen. Nächster Start in mindestens ${state.intervalSeconds} Sekunden.`
        });
        if (state.status === 'running') await scheduleNextRun(waiting);
        sendResponse({ ok: true, state: waiting });
        return;
      }
      sendResponse({ ok: true, state: await getState() });
      return;
    }

    if (message.type === 'demo:error') {
      const state = await getState();
      if (state && sender.tab?.id === state.tabId) {
        await failRun(String(message.message || 'Unbekannter Fehler in der Demo.'));
        sendResponse({ ok: true, state: await getState() });
        return;
      }
      sendResponse({ ok: true, state });
      return;
    }

    if (message.type === 'popup:getState') {
      sendResponse({ ok: true, state: await getState() });
      return;
    }

    sendResponse({ ok: false, error: 'Unbekannte Aktion.' });
  })().catch(error => {
    sendResponse({ ok: false, error: error?.message || 'Ein Fehler ist aufgetreten.' });
  });
  return true;
});

const termInput = document.getElementById('term');
const clickLinkInput = document.getElementById('clickLink');
const totalInput = document.getElementById('total');
const gapAmountInput = document.getElementById('gapAmount');
const gapUnitInput = document.getElementById('gapUnit');
const statusEl = document.getElementById('status');
const progressEl = document.getElementById('progress');
const messageEl = document.getElementById('message');
const startButton = document.getElementById('start');
const pauseButton = document.getElementById('pause');
const resumeButton = document.getElementById('resume');
const stopButton = document.getElementById('stop');

function render(state) {
  if (!state) return;
  const labels = {
    running: 'Läuft', paused: 'Pausiert', stopped: 'Angehalten',
    complete: 'Abgeschlossen', error: 'Fehler'
  };
  statusEl.textContent = labels[state.status] || 'Bereit';
  const total = Math.max(1, Number(state.totalRuns) || 1);
  const done = Math.max(0, Number(state.completedRuns) || 0);
  progressEl.textContent = `${done} / ${total} Durchläufe`;
  messageEl.textContent = state.message || '';
  const active = state.status === 'running' || state.status === 'paused';
  startButton.disabled = active;
  pauseButton.disabled = state.status !== 'running';
  resumeButton.disabled = state.status !== 'paused';
  stopButton.disabled = !active;
}

async function send(type, extra = {}) {
  try {
    const result = await chrome.runtime.sendMessage({ type, ...extra });
    if (!result?.ok) throw new Error(result?.error || 'Keine Antwort vom Hintergrunddienst.');
    if (result.state) render(result.state);
  } catch (error) {
    statusEl.textContent = 'Fehler';
    messageEl.textContent = error.message || 'Die Erweiterung antwortet nicht. Bitte auf der Erweiterungsseite neu laden.';
  }
}

function setPauseControlsFromSeconds(seconds) {
  const value = Math.max(10, Math.min(3600, Number(seconds) || 30));
  if (value >= 60 && value % 60 === 0) {
    gapUnitInput.value = 'minutes';
    gapAmountInput.value = String(value / 60);
  } else {
    gapUnitInput.value = 'seconds';
    gapAmountInput.value = String(value);
  }
  updatePauseBounds();
}

function updatePauseBounds() {
  if (gapUnitInput.value === 'minutes') {
    gapAmountInput.min = '1';
    gapAmountInput.max = '60';
    gapAmountInput.value = String(Math.max(1, Math.min(60, Number.parseInt(gapAmountInput.value, 10) || 1)));
  } else {
    gapAmountInput.min = '10';
    gapAmountInput.max = '3599';
    gapAmountInput.value = String(Math.max(10, Math.min(3599, Number.parseInt(gapAmountInput.value, 10) || 30)));
  }
}

async function loadSettings() {
  try {
    const saved = await chrome.storage.local.get(['googleDemoTerm', 'googleDemoClickLink', 'googleDemoTotalRuns', 'googleDemoIntervalSeconds', 'googleInteractionDemoState']);
    if (saved.googleDemoTerm) termInput.value = saved.googleDemoTerm;
    if (saved.googleDemoClickLink) clickLinkInput.value = saved.googleDemoClickLink;
    if (saved.googleDemoTotalRuns) totalInput.value = String(saved.googleDemoTotalRuns);
    if (saved.googleDemoIntervalSeconds) setPauseControlsFromSeconds(saved.googleDemoIntervalSeconds);
    if (saved.googleInteractionDemoState) render(saved.googleInteractionDemoState);
  } catch (error) {
    messageEl.textContent = 'Einstellungen konnten nicht geladen werden: ' + error.message;
  }
  void send('popup:getState');
}

startButton.addEventListener('click', async () => {
  const term = termInput.value.trim();
  const clickLink = clickLinkInput.value.trim();
  const totalRuns = Math.max(1, Math.min(200, Number.parseInt(totalInput.value, 10) || 1));
  updatePauseBounds();
  const pauseAmount = Number.parseInt(gapAmountInput.value, 10) || 30;
  const intervalSeconds = pauseAmount * (gapUnitInput.value === 'minutes' ? 60 : 1);

  if (!term) {
    statusEl.textContent = 'Suchbegriff fehlt';
    messageEl.textContent = 'Bitte zuerst einen Suchbegriff eingeben.';
    return;
  }

  totalInput.value = String(totalRuns);
  await chrome.storage.local.set({
    googleDemoTerm: term,
    googleDemoClickLink: clickLink,
    googleDemoTotalRuns: totalRuns,
    googleDemoIntervalSeconds: intervalSeconds
  });
  void send('popup:start', { term, totalRuns, intervalSeconds, clickLink });
});

pauseButton.addEventListener('click', () => void send('popup:pause'));
resumeButton.addEventListener('click', () => void send('popup:resume'));
stopButton.addEventListener('click', () => void send('popup:stop'));

gapUnitInput.addEventListener('change', updatePauseBounds);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.googleInteractionDemoState) {
    render(changes.googleInteractionDemoState.newValue);
  }
});

void loadSettings();

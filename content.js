(() => {
  'use strict';

  if (document.getElementById('serhano-spam-helper-host')) return;

  const STORE_KEY = 'serhanoSpamHelperStateV19';
  const LEGACY_STORE_KEYS = ['serhanoSpamHelperStateV18', 'serhanoSpamHelperStateV17', 'serhanoSpamHelperStateV16', 'serhanoSpamHelperStateV15', 'serhanoSpamHelperStateV14'];
  const DEFAULT_REPORT = 'These domains repeatedly create spam backlinks to https://serhanos.de/ without our authorization. We did not request or approve these links. They appear in our Semrush backlink review as unrelated, low-quality or casino/spam sites. Please review these domains for manipulative link spam.';
  const DEFAULT_BRAND = 'Serhanos Juwelier';
  const DEFAULT_CATEGORY = 'Die Seite enthält bezahlte Links';
  const DEFAULT_DETAILS = '';
  const MAX_URLS = 300;

  const CATEGORIES = [
    'Auf der Seite werden Spaminhalte angezeigt',
    'Die Seite weist Spam-Verhalten oder Spam-Aktivitäten auf',
    'Die Seite zeigt betrügerisches Verhalten',
    'Die Seite ist von geringer Qualität',
    'Die Seite enthält bezahlte Links',
    'Sonstiges'
  ];

  const host = document.createElement('div');
  host.id = 'serhano-spam-helper-host';
  host.style.cssText = 'all:initial;position:fixed;right:18px;bottom:18px;z-index:2147483647;';
  document.documentElement.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>
      *{box-sizing:border-box}.panel{width:410px;max-height:90vh;overflow:auto;background:#202124;color:#f1f3f4;border:1px solid #5f6368;border-radius:12px;box-shadow:0 6px 28px #0008;font:13px/1.45 Arial,sans-serif}.head{display:flex;align-items:center;justify-content:space-between;padding:11px 13px;background:#303134;position:sticky;top:0;z-index:2}.head strong{font-size:14px}.hide{color:#fff;background:transparent;border:0;font-size:19px;cursor:pointer}.body{padding:12px}label{display:block;margin:9px 0 4px;color:#bdc1c6;font-weight:600}input,textarea,select{width:100%;padding:8px;border:1px solid #5f6368;border-radius:6px;background:#303134;color:#fff;font:13px Arial,sans-serif}textarea{resize:vertical;min-height:62px}#urls{min-height:115px}#report{min-height:75px}#details{min-height:58px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:11px}button.action{border:0;border-radius:6px;padding:10px 8px;cursor:pointer;font-weight:700;color:#fff;background:#1a73e8}button.secondary{background:#5f6368}button.danger{background:#a50e0e}button:disabled{opacity:.45;cursor:not-allowed}.status{padding:9px;margin:10px 0 0;background:#303134;border-left:3px solid #8ab4f8;border-radius:4px;white-space:pre-wrap}.status.warn{border-left-color:#fbbc04}.status.error{border-left-color:#ea4335}.progress{color:#bdc1c6;margin-top:7px}.hint{color:#bdc1c6;font-size:11px;margin-top:8px}.mini{font-size:11px;color:#bdc1c6;font-weight:400}.step{padding:8px;border-radius:6px;background:#263238;color:#cfe8ff;margin-top:8px}.counter{float:right;color:#bdc1c6;font-size:11px}
    </style>
    <section class="panel">
      <header class="head"><strong>Google – Spam-Meldehilfe v2.2.0 (echt menschlich)</strong><button class="hide" id="hide" title="Panel einklappen">−</button></header>
      <div class="body">
        <label for="brand">Marke / Firmenname (optional)</label><input id="brand" type="text" placeholder="z. B. Serhano’s Juwelier">
        <label for="ownedSite">Eigene Website / Domain (optional)</label><input id="ownedSite" type="text" placeholder="z. B. https://serhanos.com">
        <label for="category">Google-Kategorie</label><select id="category"><option value="">— Kategorie auswählen —</option></select>
        <div class="hint">„Sonstiges“ nur wählen, wenn der konkrete Verstoß tatsächlich eine andere missbräuchliche Such- oder SEO-Strategie betrifft. Für unnatürliche/gekaufte Links ist ggf. „Die Seite enthält bezahlte Links“ passender.</div>
        <label for="report">Was genau ist passiert? <span class="mini">(Pflichtfeld, max. 300 Zeichen)</span><span class="counter" id="charCount">0 / 300</span></label><textarea id="report" maxlength="300"></textarea>
        <label for="details">Weitere Informationen <span class="mini">(optional)</span></label><textarea id="details" placeholder="Konkrete Beobachtungen, Linktexte oder Nachweise – falls vorhanden."></textarea>
        <label for="batchSize">URLs je Stapel</label><select id="batchSize"><option>1</option><option>2</option><option>3</option><option>4</option><option selected>5</option></select>
        <label for="urls">Spam-URLs – eine pro Zeile <span class="mini">(max. 300 eindeutige URLs pro Liste)</span></label><textarea id="urls" placeholder="https://beispiel.de/konkrete-spam-seite"></textarea>
        <div class="actions">
          <button class="action" id="start">Liste laden / starten</button>
          <button class="action secondary" id="pause">Pause</button>
          <button class="action" id="prepare">Automatisch vorbereiten</button>
          <button class="action danger" id="reset">Stop / zurücksetzen</button>
          <button class="action secondary" id="confirm" style="grid-column:1/3">Abgeschickt – nächsten Stapel freigeben</button>
        </div>
        <div class="step">Ablauf: Die Erweiterung verarbeitet den aktuellen Stapel, wählt die von dir festgelegte Kategorie, klickt „Weiter“ und füllt die Google-Felder. Bei CAPTCHA pausiert sie. Vor „Senden“ hält sie an: Prüfe die Angaben und sende selbst ab.</div>
        <label style="display:flex;align-items:center;gap:8px;margin-top:10px;color:#bdc1c6;font-weight:600"><input type="checkbox" id="autosend" style="width:auto"> Automatisch „Senden“ klicken, sobald das CAPTCHA gelöst ist</label>
        <div class="status" id="status">Bereit. Für den ersten Test bitte nur eine konkrete URL verwenden.</div>
        <div class="progress" id="progress">Noch keine URL-Liste geladen.</div>
        <div class="hint">Keine CAPTCHA-Umgehung. Kein automatischer Klick auf „Senden“. Die Erweiterung kann nicht feststellen, ob Google eine Meldung tatsächlich angenommen hat. Nur konkrete, belegbare Verstöße melden.</div>
      </div>
    </section>`;

  const $ = id => shadow.getElementById(id);
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const norm = s => (s || '').toLocaleLowerCase('de').replace(/\s+/g, ' ').trim();
  const compact = s => norm(s).replace(/[\s\u00a0]+/g, '');
  const inPanel = el => !!(el && el.closest && el.closest('#serhano-spam-helper-host'));
  const visible = el => {
    if (!el || !el.getClientRects().length) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  };
  const FIELD_SELECTOR = 'input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]),textarea,[contenteditable="true"]';
  const QUERY_RE = /exakte abfrage|exakte anfrage|suchanfrage|search query|exact query/;
  const ADDITIONAL_RE = /gibt es noch etwas|weitere informationen|zusätzliche informationen|anything else|additional information|additional details/;
  const REQUIRED_RE = /was genau ist passiert|what exactly happened|beschreibung des verstoßes|describe the issue/;
  const URL_RE = /url|website|webseite|seite|link|adresse|page/;

  const uniqueUrls = txt => {
    const seen = new Set();
    const result = [];
    for (const raw of txt.split(/[\r\n]+/).map(x => x.trim()).filter(Boolean)) {
      let key = raw;
      try {
        const parsed = new URL(raw);
        parsed.hostname = parsed.hostname.toLowerCase();
        key = parsed.href;
      } catch (_) {
        key = raw;
      }
      if (!seen.has(key)) { seen.add(key); result.push(raw); }
    }
    return result;
  };

  const state = {
    brand: DEFAULT_BRAND, ownedSite: 'https://serhanos.de', query: '', category: DEFAULT_CATEGORY, report: DEFAULT_REPORT, details: DEFAULT_DETAILS,
    autosend: false,
    batchSize: 5, urlsText: '', urls: [], index: 0, pendingCount: 0,
    phase: 'idle', paused: false, captchaDetected: false, running: false, autoResume: false
  };

  for (const category of CATEGORIES) {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    $('category').appendChild(option);
  }
  $('category').value = DEFAULT_CATEGORY;
  $('ownedSite').value = state.ownedSite;
  $('report').value = DEFAULT_REPORT;

  function setStatus(message, kind='') {
    $('status').textContent = message;
    $('status').className = `status ${kind}`.trim();
  }
  function updateCount() { $('charCount').textContent = `${$('report').value.length} / 300`; }
  function setProgress() {
    const n = state.urls.length;
    const pending = state.pendingCount ? ` · aktueller Stapel: ${state.pendingCount}` : '';
    $('progress').textContent = n
      ? `Fortschritt: ${state.index} / ${n} URLs${pending}`
      : 'Noch keine URL-Liste geladen.';
  }
  function readInputs() {
    state.brand = $('brand').value.trim();
    state.ownedSite = $('ownedSite').value.trim();
    state.category = $('category').value;
    state.report = $('report').value.trim();
    state.details = $('details').value.trim();
    state.autosend = $('autosend').checked;
    state.batchSize = Math.max(1, Math.min(5, Number($('batchSize').value) || 5));
    state.urlsText = $('urls').value;
  }
  async function persist() {
    try {
      if (!chrome.runtime || !chrome.runtime.id) throw new Error('Erweiterung wurde neu geladen');
      await chrome.storage.local.set({ [STORE_KEY]: { ...state, running: false } });
      return true;
    } catch (error) {
      setStatus('Speichern nicht möglich (' + error.message + '). Bitte diese Google-Seite neu laden und danach fortfahren.', 'error');
      return false;
    }
  }
  async function save() {
    readInputs();
    const ok = await persist();
    updateCount();
    setProgress();
    return ok;
  }

  // Führt die Maus in einer natürlichen Bezier-Kurve zum Element – mit vielen
  // kleinen Zwischenbewegungen, wie in der „Human Like“-Vorlage.
  async function humanMouseMove(el) {
    try {
      const rect = el.getBoundingClientRect();
      const endX = rect.left + rect.width / 2 + (Math.random() - 0.5) * 8;
      const endY = rect.top + rect.height / 2 + (Math.random() - 0.5) * 8;
      const startX = window.innerWidth * 0.15 + Math.random() * window.innerWidth * 0.7;
      const startY = window.innerHeight * 0.15 + Math.random() * window.innerHeight * 0.7;
      const cp1x = startX + (endX - startX) * (0.3 + Math.random() * 0.4);
      const cp1y = startY + (endY - startY) * (0.3 + Math.random() * 0.4);
      const cp2x = startX + (endX - startX) * (0.6 + Math.random() * 0.3);
      const cp2y = startY + (endY - startY) * (0.6 + Math.random() * 0.3);
      const steps = 15 + Math.floor(Math.random() * 10);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        const x = u * u * u * startX + 3 * u * u * t * cp1x + 3 * u * t * t * cp2x + t * t * t * endX;
        const y = u * u * u * startY + 3 * u * u * t * cp1y + 3 * u * t * t * cp2y + t * t * t * endY;
        el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y }));
        await sleep(10 + Math.random() * 25);
      }
    } catch (_) {}
  }

  // Ein menschlicher Klick: Maus fährt in einer Kurve hin, Hover, kurz Pause,
  // Druck, Loslassen, kurz Pause – kein harter Bot-Klick.
  async function clickElement(el) {
    if (!el) return;
    try {
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      await humanMouseMove(el);
      await sleep(80 + Math.random() * 180);
      const rect = el.getBoundingClientRect();
      const opts = {
        bubbles: true,
        cancelable: true,
        view: window,
        clientX: rect.left + rect.width / 2 + (Math.random() - 0.5) * Math.min(12, rect.width / 3),
        clientY: rect.top + rect.height / 2 + (Math.random() - 0.5) * Math.min(12, rect.height / 3)
      };
      el.dispatchEvent(new MouseEvent('mouseover', opts));
      await sleep(30 + Math.random() * 50);
      el.dispatchEvent(new MouseEvent('mouseenter', opts));
      await sleep(20 + Math.random() * 40);
      el.dispatchEvent(new MouseEvent('mousedown', opts));
      await sleep(40 + Math.random() * 90);
      el.dispatchEvent(new MouseEvent('mouseup', opts));
      el.dispatchEvent(new MouseEvent('click', opts));
      await sleep(100 + Math.random() * 200);
    } catch (_) {}
  }

  // ---------- Kategorie ----------
  function resolveChoice(textElement) {
    let control = textElement.closest('[role="radio"],[role="option"],[role="checkbox"]');
    if (!control && textElement.matches('input[type="radio"],input[type="checkbox"]')) control = textElement;
    const label = textElement.closest('label');
    if (!control && label) control = label.control || label.querySelector('input[type="radio"],input[type="checkbox"],[role="radio"]');
    if (!control) {
      let node = textElement;
      while (node && node !== document.body && !control) {
        if (node.id) control = document.querySelector(`[aria-labelledby~="${CSS.escape(node.id)}"]`);
        node = node.parentElement;
      }
    }
    if (!control) {
      let node = textElement;
      for (let depth = 0; depth < 4 && node.parentElement && node.parentElement !== document.body; depth++) {
        node = node.parentElement;
        const radios = node.querySelectorAll('input[type="radio"],[role="radio"]');
        if (radios.length === 1) { control = radios[0]; break; }
        if (radios.length > 1) break;
      }
    }
    return { textElement, label, control: control || null };
  }

  function findCategoryMatch(category) {
    const wanted = compact(category);
    if (!wanted) return null;
    const exact = [];
    const partial = [];
    for (const el of document.querySelectorAll('[role="radio"][aria-label],input[type="radio"][aria-label]')) {
      if (!inPanel(el) && compact(el.getAttribute('aria-label')) === wanted) exact.push(el);
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const txt = compact(node.textContent || '');
      if (!txt || !txt.includes(wanted)) continue;
      const parent = node.parentElement;
      if (!parent || inPanel(parent) || !visible(parent)) continue;
      if (/^(script|style|noscript|textarea|option)$/i.test(parent.tagName)) continue;
      (txt === wanted ? exact : partial).push(parent);
    }
    const choices = [...exact, ...partial].map(resolveChoice);
    return choices.find(choice => choice.control) || choices[0] || null;
  }

  function isSelected(choice) {
    const el = choice.control;
    if (!el) return null;
    if (el.matches('input')) return !!el.checked;
    const flag = el.getAttribute('aria-checked') || el.getAttribute('aria-selected');
    if (flag === 'true' || el.getAttribute('data-state') === 'checked') return true;
    if (flag === 'false') return false;
    const input = el.querySelector('input[type="radio"],input[type="checkbox"]');
    if (input) return !!input.checked;
    return null;
  }

  // Klickt nacheinander höchstens je einmal auf Beschriftung, Auswahlfeld und Text
  // und hört sofort auf, sobald Google die Auswahl bestätigt.
  async function chooseCategory(choice) {
    if (isSelected(choice) === true) return true;
    const targets = [choice.label, choice.control, choice.textElement].filter((el, i, all) => el && all.indexOf(el) === i);
    for (const target of targets) {
      clickElement(target);
      await humanSleep(250, 600);
      if (isSelected(choice) === true) return true;
    }
    return isSelected(choice);
  }

  // ---------- Schaltflächen ----------
  function buttonText(el) { return norm(`${el.innerText || ''} ${el.getAttribute('aria-label') || ''}`); }
  function pageButtons(selector='button,[role="button"]') {
    return [...document.querySelectorAll(selector)].filter(el => !inPanel(el) && visible(el));
  }
  function findNextButton() {
    return pageButtons().find(el => {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
      return /^(weiter|next)(\b|\s|$)/.test(buttonText(el));
    }) || null;
  }
  // Wird ausschließlich zur Erkennung von Schritt 2/2 verwendet – niemals angeklickt.
  function sendButtonVisible() {
    return pageButtons().some(el => /^(senden|absenden|submit|send)(\b|\s|$)/.test(buttonText(el)));
  }
  function findAddUrlButton() {
    return pageButtons('button,[role="button"],a').find(el => {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
      return /url.*hinzufügen|hinzufügen.*url|weitere.*hinzufügen|seite.*hinzufügen|add.*url|add another|weitere url/.test(buttonText(el));
    }) || null;
  }
  function formErrors() {
    const texts = [...document.querySelectorAll('[role="alert"],[aria-live="assertive"]')]
      .filter(el => !inPanel(el) && visible(el))
      .map(el => (el.innerText || '').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    return [...new Set(texts)].join(' · ').slice(0, 220);
  }

  // ---------- CAPTCHA ----------
  function captchaVisible() {
    const frames = [...document.querySelectorAll('iframe')].filter(visible);
    const recaptchaChallenge = frames.some(frame => {
      const label = norm(`${frame.title} ${frame.getAttribute('src')}`);
      const rect = frame.getBoundingClientRect();
      const onPage = rect.bottom + window.scrollY > 0 && rect.right + window.scrollX > 0;
      return (label.includes('recaptcha') && (label.includes('challenge') || label.includes('/bframe') || /recaptcha checkbox/.test(label)))
        && rect.width >= 180 && rect.height >= 60 && onPage;
    });
    const bodyText = norm(document.body?.innerText || '');
    const challengeText = /ich bin kein roboter|i am not a robot|wähle alle bilder|select all images|bestätigen sie, dass sie kein roboter/.test(bodyText);
    return recaptchaChallenge || challengeText;
  }

  function pauseForCaptcha() {
    if (!state.urls.length || state.phase === 'idle' || state.phase === 'complete') return;
    if (!captchaVisible()) return;
    if (!state.captchaDetected) {
      state.captchaDetected = true;
      state.paused = true;
      $('pause').textContent = 'Fortsetzen';
      persist();
    }
    setStatus('CAPTCHA erkannt. Automatik pausiert. Bitte CAPTCHA selbst lösen. Danach „Fortsetzen“ drücken und „Automatisch vorbereiten“ erneut starten.', 'warn');
  }

  // ---------- Formularfelder ----------
  function setNativeValue(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, value); else el.value = value;
    el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: value }));
  }

  // Trägt einen Wert so ein, wie es eine echte Eingabe täte: zuerst über den
  // Bearbeitungsbefehl des Browsers (löst echte Eingabeereignisse aus), ersatzweise
  // über den nativen Setter. Gibt nur dann true zurück, wenn der Wert wirklich im Feld steht.
  // Zufällige Wartezeiten statt fester Sekunden – wie ein Mensch, der liest
  // und klickt, mal schneller, mal langsamer.
  const humanSleep = (minMs, maxMs) => sleep(minMs + Math.random() * ((maxMs || minMs * 1.6) - minMs));

  // Tippt Zeichen für Zeichen mit unregelmäßigem Rhythmus, gelegentlichem
  // Vertipper und Korrektur – wie die „Human Like“-Vorlage.
  async function typeLikeHuman(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    const setValue = v => { if (setter) setter.call(el, v); else el.value = v; };
    el.focus();
    await humanSleep(120, 350);
    setValue('');
    el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'deleteContentBackward' }));
    let typed = '';
    for (const ch of value) {
      if (Math.random() < 0.02 && ch !== ' ') {
        const wrong = String.fromCharCode(ch.charCodeAt(0) + (Math.random() > 0.5 ? 1 : -1));
        typed += wrong;
        setValue(typed);
        el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: wrong }));
        await humanSleep(150, 350);
        typed = typed.slice(0, -1);
        setValue(typed);
        el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'deleteContentBackward' }));
        await humanSleep(80, 200);
      }
      typed += ch;
      setValue(typed);
      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: ch }));
      // An Wortenden und Satzzeichen hält die Hand kurz inne, ab und zu denkst
      // du kurz nach.
      if (/[.!?:;]/.test(ch)) {
        await humanSleep(120, 320);
      } else if (ch === ' ') {
        await humanSleep(60, 200);
      } else if (Math.random() < 0.03) {
        await humanSleep(300, 800);
      } else {
        await humanSleep(30, 110);
      }
    }
    el.dispatchEvent(new Event('change', { bubbles: true }));
    await humanSleep(80, 200);
  }

  async function setFieldValue(el, value) {
    if (!el || typeof value !== 'string') return false;
    const read = () => (el.isContentEditable ? el.textContent : el.value);
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    if (el.isContentEditable) {
      el.focus();
      el.textContent = value;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: value }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(60);
    } else {
      await typeLikeHuman(el, value);
    }
    el.blur();
    await sleep(60);
    return el.isConnected && read() === value;
  }

  function labelInfo(el) {
    const parts = [el.getAttribute('placeholder'), el.getAttribute('aria-label'), el.getAttribute('name')];
    for (const id of (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)) {
      const ref = document.getElementById(id);
      if (ref) parts.push(ref.textContent);
    }
    for (const label of (el.labels || [])) parts.push(label.textContent);
    // Beschriftung aus der nächsten Umgebung, die nur dieses eine Feld enthält.
    let node = el.parentElement;
    let near = '';
    for (let depth = 0; node && node !== document.body && depth < 6; depth++, node = node.parentElement) {
      if (node.querySelectorAll(FIELD_SELECTOR).length > 1) break;
      const text = node.innerText || '';
      if (text.length > 300) break;
      near = text;
    }
    parts.push(near);
    return norm(parts.filter(Boolean).join(' '));
  }

  function visibleFields() {
    return [...document.querySelectorAll(FIELD_SELECTOR)].filter(el => {
      if (inPanel(el) || !visible(el) || el.disabled || el.readOnly) return false;
      if (el.isContentEditable) return true;
      if (el.tagName === 'TEXTAREA') return true;
      return ['text','url','search'].includes((el.getAttribute('type') || 'text').toLowerCase());
    });
  }

  function findReportFields() {
    const fields = visibleFields();
    const info = new Map(fields.map(el => [el, labelInfo(el)]));
    const query = fields.find(el => QUERY_RE.test(info.get(el))) || null;
    let additional = fields.find(el => el !== query && el.tagName !== 'INPUT' && ADDITIONAL_RE.test(info.get(el)))
      || fields.find(el => el !== query && ADDITIONAL_RE.test(info.get(el))) || null;
    const required = fields.find(el => el !== query && el !== additional && REQUIRED_RE.test(info.get(el))) || null;
    if (!additional && !required && sendButtonVisible()) {
      // Ersatz-Erkennung: letzter Schritt mit „Senden“ und genau einem mehrzeiligen Textfeld.
      const areas = fields.filter(el => el !== query && el.tagName !== 'INPUT');
      if (areas.length === 1) additional = areas[0];
    }
    return { query, additional, required };
  }
  function reportStepVisible() {
    const f = findReportFields();
    return !!(f.additional || f.required);
  }

  function findUrlFields() {
    const inputs = visibleFields().filter(el => el.tagName === 'INPUT' && !QUERY_RE.test(labelInfo(el)));
    const labelled = inputs.filter(el => URL_RE.test(labelInfo(el)) || el.getAttribute('type') === 'url');
    if (labelled.length) return labelled;
    // Ersatz-Erkennung: Auf dem ersten Schritt sind alle sichtbaren Textfelder URL-Felder.
    if (!reportStepVisible() && !sendButtonVisible()) return inputs;
    return [];
  }

  function currentBatch() { return state.urls.slice(state.index, state.index + state.batchSize); }

  async function waitFor(fn, maxMs=7000) {
    const start = Date.now();
    while (Date.now() - start < maxMs) {
      if (state.paused || captchaVisible()) return null;
      const value = fn();
      if (value) return value;
      await sleep(250);
    }
    return null;
  }
  // Liefert eine Meldung, wenn während des Wartens pausiert oder ein CAPTCHA erkannt wurde.
  function interrupted() {
    if (captchaVisible()) { pauseForCaptcha(); return { silent: true }; }
    if (state.paused) return { ok: false, kind: '', message: 'Pausiert. Es werden keine weiteren Formularschritte ausgeführt.' };
    return null;
  }

  async function fillUrls(batch) {
    let fields = findUrlFields();
    let attempts = 0;
    while (fields.length < batch.length && attempts < 8) {
      const add = findAddUrlButton();
      if (!add) break;
      const before = fields.length;
      clickElement(add);
      attempts++;
      await waitFor(() => findUrlFields().length > before, 2000);
      fields = findUrlFields();
      if (fields.length === before) break;
    }
    if (!fields.length) return { ok:false, message:'Auf diesem Schritt wurden keine URL-Felder erkannt. Bitte prüfe, ob du im Google-Formular beim URL-Schritt bist.' };
    if (fields.length < batch.length) return { ok:false, message:`Google zeigt ${fields.length} URL-Feld(er), gebraucht werden ${batch.length}. Stapelgröße reduzieren oder fehlende Felder manuell ergänzen.` };
    for (let i = 0; i < batch.length; i++) {
      // Felder jedes Mal neu ermitteln: Google kann sie nach einer Eingabe neu aufbauen.
      // Zwischen den Feldern eine kleine menschliche Pause.
      await humanSleep(300, 900);
      const field = findUrlFields()[i];
      if (!field || !(await setFieldValue(field, batch[i]))) {
        return { ok:false, message:`URL ${i + 1} konnte nicht zuverlässig in das Google-Feld übernommen werden. Bitte dieses Feld manuell prüfen; der Fortschritt wurde nicht erhöht.` };
      }
    }
    // Überzählige, noch gefüllte Felder aus einem früheren Versuch leeren.
    const rest = findUrlFields().slice(batch.length);
    for (const field of rest) { if (field.value) await setFieldValue(field, ''); }
    return { ok:true };
  }
  function urlsStillPresent(batch) {
    const values = findUrlFields().map(el => el.value);
    return batch.every((url, i) => values[i] === url);
  }

  async function fillReport() {
    // Kurz warten, damit Schritt 2/2 stabil sichtbar ist, bevor geschrieben wird.
    await humanSleep(1500, 3200);
    const { query, additional, required } = findReportFields();
    // In Googles aktuellem Formular heißt das Textfeld
    // „Gibt es noch etwas, das wir wissen sollten?“.
    const reportTarget = additional || required;
    if (!reportTarget) {
      return { ok:false, message:'Das Google-Feld „Weitere Informationen“ wurde nicht erkannt. Erwartet wird das Feld „Gibt es noch etwas, das wir wissen sollten?“. Bitte prüfe, ob du auf Schritt 2/2 bist und starte die Vorbereitung erneut.' };
    }
    const max = Number(reportTarget.getAttribute('maxlength')) || 300;
    const report = state.report;
    if (report.length > max) {
      return { ok:false, message:`Der Meldungstext hat ${report.length} Zeichen; Google erlaubt hier höchstens ${max}. Es wurde nichts gekürzt oder eingetragen.` };
    }

    // Die Suchanfrage ist ein separates Google-Feld. Wie in der früheren
    // funktionierenden Fassung wird dafür der Markenname verwendet, sofern vorhanden.
    const queryValue = (state.brand || '').trim();
    if (query && queryValue && !(await setFieldValue(query, queryValue))) {
      return { ok:false, message:'Die Google-Suchanfrage konnte nicht zuverlässig eingetragen werden. Bitte das Feld manuell prüfen; der Stapel bleibt offen.' };
    }
    if (!(await setFieldValue(reportTarget, report))) {
      return { ok:false, message:'Google hat den Meldungstext nicht zuverlässig übernommen. Bitte das Feld „Weitere Informationen“ manuell prüfen; der Stapel bleibt offen.' };
    }
    // Pflichtfeld „Linkkaufwebsite“: Google verlangt hier die Ziel-URL der
    // gekauften Links. Wir tragen die eigene Website ein, sofern angegeben.
    const owned = (state.ownedSite || '').trim();
    let ownedNote = '';
    if (owned) {
      // Keine CAPTCHA- oder Verifizierungsfelder anfassen.
      const empties = visibleFields().filter(el =>
        el.tagName === 'INPUT' && el !== query && el !== reportTarget && !el.value &&
        !/captcha|robot|verifizier|verification/i.test(labelInfo(el)) &&
        (el.required || el.getAttribute('aria-required') === 'true' || /linkkauf/i.test(labelInfo(el))));
      for (const el of empties) {
        await setFieldValue(el, owned);
        await humanSleep(500, 1000);
        const rejected = el.getAttribute('aria-invalid') === 'true' ||
          (typeof el.checkValidity === 'function' && !el.checkValidity());
        if (rejected) {
          ownedNote = ' Achtung: Google hat die eigene Website im Pflichtfeld nicht übernommen. Bitte in das Feld klicken und die Website kurz von Hand neu eintippen – sonst bleibt „Senden“ inaktiv.';
        } else {
          ownedNote = ' Das Pflichtfeld „Linkkaufwebsite“ wurde mit der eigenen Website gefüllt.';
        }
      }
    }
    const queryNote = query && queryValue ? ' Suchanfrage wurde ebenfalls mit dem Markennamen ausgefüllt.' : '';
    if (state.phase !== 'urls_filled' && state.phase !== 'await_manual_submit') {
      // Die URLs dieses Berichts stammen nicht nachweislich aus dem aktuellen Stapel.
      return { ok:false, kind:'warn', message:`Meldungstext eingetragen (${report.length}/${max} Zeichen).${queryNote} Achtung: Die URLs dieses Berichts wurden nicht von der Erweiterung eingetragen. Der Stapel kann deshalb nicht als erledigt bestätigt werden. Bitte auf Google zurück zu Schritt 1 gehen und „Automatisch vorbereiten“ dort starten.` };
    }
    state.phase = 'await_manual_submit';
    autoSendDoneForBatch = false;
    await persist();
    return { ok:true, kind:'warn', message:`Meldungstext in „Weitere Informationen“ eingetragen (${report.length}/${max} Zeichen).${queryNote}${ownedNote} Bitte Inhalt kontrollieren, CAPTCHA selbst lösen und die Meldung selbst absenden. Die Automatik stoppt vor „Senden“.` };
  }

  async function runPreparation() {
    // Direkt auf Schritt 2/2? Dann nur die Textfelder befüllen und anhalten.
    if (reportStepVisible()) return fillReport();

    const batch = currentBatch();
    if (!batch.length) {
      state.phase = 'complete';
      return { ok:true, kind:'', message:'Alle URLs dieser Liste sind bearbeitet.' };
    }

    // Auf das dynamisch geladene Google-Formular warten.
    const formReady = await waitFor(() => findUrlFields().length > 0 || !!findCategoryMatch(state.category), 8000);
    const stop = interrupted();
    if (stop) return stop;
    if (!formReady) {
      return { ok:false, kind:'warn', message:'Das Google-Meldeformular wurde auf dieser Seite nicht erkannt. Es wurde nichts verändert. Bitte prüfe, ob du angemeldet bist und das Formular „Spam melden“ sichtbar ist.' };
    }

    // Kurz warten, damit Google das Formular vollständig aufgebaut hat – jede
    // Runde mit etwas anderer Dauer.
    await humanSleep(2000, 4000);

    let urlsFilled = false;
    let categoryChosen = false;
    // Höchstens drei Formularseiten vor Schritt 2/2 – verhindert Endlosschleifen.
    for (let page = 0; page < 3; page++) {
      let didSomething = false;

      if (!urlsFilled && findUrlFields().length) {
        const urlResult = await fillUrls(batch);
        if (!urlResult.ok) return { ok:false, kind:'warn', message:urlResult.message };
        urlsFilled = true;
        didSomething = true;
      }

      if (!categoryChosen) {
        const match = findCategoryMatch(state.category);
        if (match) {
          const selected = await chooseCategory(match);
          if (selected !== true) {
            return { ok:false, kind:'warn', message:'Die Kategorieauswahl konnte von Google nicht eindeutig bestätigt werden. Bitte wähle die Kategorie direkt auf der Seite aus und drücke danach erneut „Automatisch vorbereiten“. Es wird nicht zum nächsten Schritt weitergeklickt.' };
          }
          categoryChosen = true;
          didSomething = true;
        } else if (urlsFilled && page === 0 && document.querySelector('input[type="radio"],[role="radio"]')) {
          return { ok:false, kind:'warn', message:`Die Kategorie „${state.category}“ wurde auf dieser Seite nicht gefunden. Bitte Kategorie in der Erweiterung prüfen oder direkt auf Google auswählen und erneut „Automatisch vorbereiten“ drücken.` };
        }
      }

      if (!didSomething) {
        return { ok:false, kind:'warn', message:'Der Formularschritt wurde nicht sicher erkannt. Es wurde nichts abgesendet. Bitte prüfe die sichtbare Google-Seite.' };
      }

      // Google kann die URL-Felder nach der Kategorieauswahl neu aufbauen: Werte prüfen.
      if (urlsFilled && findUrlFields().length && !urlsStillPresent(batch)) {
        const again = await fillUrls(batch);
        if (!again.ok || !urlsStillPresent(batch)) {
          return { ok:false, kind:'warn', message:'Google hat die eingetragenen URLs wieder verworfen. Bitte die URL-Felder direkt auf Google prüfen; der Fortschritt wurde nicht erhöht.' };
        }
      }
      if (urlsFilled) {
        state.pendingCount = batch.length;
        state.phase = 'urls_filled';
        await persist();
        setProgress();
      }

      const next = await waitFor(findNextButton, 4000);
      let stopNow = interrupted();
      if (stopNow) return stopNow;
      if (!next) {
        const errors = formErrors();
        return { ok:false, kind:'warn', message:'URL-Felder/Kategorie sind vorbereitet, aber „Weiter“ ist nicht verfügbar.' + (errors ? ` Google meldet: ${errors}.` : '') + ' Bitte die Angaben auf Google prüfen, dort auf „Weiter“ klicken und dann erneut „Automatisch vorbereiten“ drücken.' };
      }
      clickElement(next);

      // Erst weitermachen, wenn wirklich ein neuer Schritt sichtbar ist. Die noch
      // sichtbaren Felder des alten Schritts zählen nicht als neuer Schritt.
      const reached = await waitFor(() => {
        if (reportStepVisible()) return 'report';
        if (!urlsFilled && findUrlFields().length) return 'more';
        if (!categoryChosen && findCategoryMatch(state.category)) return 'more';
        return null;
      }, 10000);
      stopNow = interrupted();
      if (stopNow) return stopNow;

      if (reached === 'report') {
        if (!urlsFilled) state.phase = 'ready';
        return fillReport();
      }
      if (reached !== 'more') {
        const errors = formErrors();
        return { ok:false, kind:'warn', message:'Nach „Weiter“ ist Schritt 2/2 nicht erschienen.' + (errors ? ` Google meldet: ${errors}.` : '') + ' Es wurde nichts abgesendet. Prüfe die Google-Seite; wenn du auf Schritt 2/2 bist, klicke erneut „Automatisch vorbereiten“.' };
      }
    }
    return { ok:false, kind:'warn', message:'Der Formularschritt wurde nicht sicher erkannt. Es wurde nichts abgesendet. Bitte prüfe die sichtbare Google-Seite.' };
  }

  async function autoPrepare() {
    if (state.running) return;
    readInputs();
    if (state.paused) { setStatus('Pausiert. Bitte erst „Fortsetzen“ drücken.', 'warn'); return; }
    if (!state.urls.length) { setStatus('Zuerst eine URL-Liste laden.', 'warn'); return; }
    if (!state.category) { setStatus('Bitte passende Kategorie auswählen.', 'error'); return; }
    if (!state.report.trim()) { setStatus('Bitte den Meldungstext eintragen.', 'error'); return; }
    if (captchaVisible()) { pauseForCaptcha(); return; }

    state.running = true;
    setStatus('Formular wird vorbereitet …');
    try {
      const result = await runPreparation();
      if (result && !result.silent) setStatus(result.message, result.kind !== undefined ? result.kind : (result.ok ? 'warn' : 'error'));
    } catch (error) {
      setStatus('Fehler bei der Formularvorbereitung: ' + error.message, 'error');
    } finally {
      state.running = false;
      await persist();
      setProgress();
    }
  }

  $('start').addEventListener('click', async () => {
    const list = uniqueUrls($('urls').value);
    if (!list.length) { setStatus('Bitte konkrete Spam-URLs einfügen – eine pro Zeile.', 'error'); return; }
    if (list.length > MAX_URLS) { setStatus(`Maximal ${MAX_URLS} eindeutige URLs pro Liste. Du hast ${list.length} eingegeben.`, 'error'); return; }
    if (!list.every(url => /^https?:\/\//i.test(url))) { setStatus('Jede URL muss mit https:// oder http:// beginnen.', 'error'); return; }
    try { list.forEach(url => new URL(url)); } catch (_) { setStatus('Mindestens eine URL ist ungültig. Bitte die Liste kontrollieren.', 'error'); return; }
    if (!$('category').value) { setStatus('Bitte eine zur Seite passende Google-Kategorie auswählen.', 'error'); return; }
    if (!$('report').value.trim()) { setStatus('Bitte den Pflicht-Meldungstext eintragen.', 'error'); return; }
    if (state.running) { setStatus('Die Vorbereitung läuft noch. Bitte kurz warten.', 'warn'); return; }
    state.urls = list;
    state.index = 0;
    state.pendingCount = Math.min(Number($('batchSize').value) || 5, list.length);
    state.phase = 'ready';
    state.paused = false;
    state.captchaDetected = false;
    state.autoResume = false;
    autoSendDoneForBatch = false;
    $('pause').textContent = 'Pause';
    if (!(await save())) return;
    setStatus(`${list.length} eindeutige URLs geladen. Erster Stapel: ${state.pendingCount}. Klicke jetzt „Automatisch vorbereiten“.`);
  });

  $('prepare').addEventListener('click', autoPrepare);

  $('pause').addEventListener('click', async () => {
    if (!state.urls.length) { setStatus('Es ist noch keine URL-Liste geladen.'); return; }
    if (state.paused && state.captchaDetected && captchaVisible()) {
      setStatus('Das CAPTCHA wird noch angezeigt. Bitte zuerst selbst lösen.', 'warn');
      return;
    }
    state.paused = !state.paused;
    if (!state.paused) state.captchaDetected = false;
    $('pause').textContent = state.paused ? 'Fortsetzen' : 'Pause';
    if (!(await save())) return;
    setStatus(state.paused ? 'Pausiert. Es werden keine weiteren Formularschritte ausgeführt.' : 'Fortsetzung freigegeben. Klicke „Automatisch vorbereiten“, um fortzufahren.');
  });

  $('confirm').addEventListener('click', async () => {
    if (state.running) { setStatus('Die Vorbereitung läuft noch. Bitte kurz warten.', 'warn'); return; }
    if (state.phase !== 'await_manual_submit' || !state.pendingCount) {
      setStatus('Es liegt kein vorbereiteter Stapel zur Bestätigung vor.', 'warn');
      return;
    }
    const ok = confirm('Hast du diese Meldung auf Google wirklich selbst abgesendet und eine Bestätigung gesehen? Nur dann wird der Stapel als erledigt markiert.');
    if (!ok) return;
    state.index = Math.min(state.urls.length, state.index + state.pendingCount);
    state.pendingCount = 0;
    state.phase = state.index >= state.urls.length ? 'complete' : 'ready';
    state.autoResume = state.phase === 'ready' && !state.paused;
    if (!(await save())) return;
    if (state.phase === 'complete') { setStatus('Alle URLs der Liste wurden von dir als abgesendet bestätigt. Google-Annahme kann die Erweiterung nicht unabhängig verifizieren.'); return; }
    const count = Math.min(state.batchSize, state.urls.length - state.index);
    if (state.autoResume) {
      setStatus(`Nächster Stapel bereit: ${count} URL(s). Ein neuer Google-Bericht wird geöffnet und automatisch vorbereitet …`);
      location.assign(location.origin + location.pathname + location.search);
    } else {
      setStatus(`Nächster Stapel bereit: ${count} URL(s). Öffne auf Google einen neuen Bericht und klicke dann „Automatisch vorbereiten“.`);
    }
  });

  $('reset').addEventListener('click', async () => {
    if (!confirm('Wirklich stoppen und den gespeicherten Fortschritt zurücksetzen?')) return;
    state.urls = []; state.urlsText = ''; state.index = 0; state.pendingCount = 0; state.phase = 'idle'; state.paused = true; state.captchaDetected = false; state.autoResume = false;
    $('urls').value = ''; $('pause').textContent = 'Pause';
    // Eine noch laufende Vorbereitung bricht durch „paused“ ab; danach wieder freigeben.
    await sleep(300);
    state.paused = false;
    if (!(await save())) return;
    setStatus('Gestoppt. URL-Liste und Fortschritt wurden zurückgesetzt.');
  });

  $('hide').addEventListener('click', () => {
    const body = shadow.querySelector('.body');
    const hidden = body.style.display === 'none';
    body.style.display = hidden ? 'block' : 'none';
    $('hide').textContent = hidden ? '−' : '+';
  });
  $('report').addEventListener('input', updateCount);
  $('urls').addEventListener('input', () => { $('progress').textContent = `${uniqueUrls($('urls').value).length} eindeutige URLs in der Eingabe`; });

  // Einstellungen schon beim Tippen sichern, nicht erst beim nächsten Knopfdruck.
  let autosaveTimer = 0;
  const autosave = () => {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => { readInputs(); persist(); }, 400);
  };
  for (const id of ['brand', 'ownedSite', 'category', 'report', 'details', 'batchSize', 'urls', 'autosend']) {
    $(id).addEventListener('input', autosave);
    $(id).addEventListener('change', autosave);
  }

  (async () => {
    let resume = false;
    try {
      const stored = await chrome.storage.local.get([STORE_KEY, ...LEGACY_STORE_KEYS]);
      const own = stored[STORE_KEY];
      const previous = own || LEGACY_STORE_KEYS.map(key => stored[key]).find(Boolean);
      if (previous && typeof previous === 'object') {
        Object.assign(state, previous);
        // Aus älteren Versionen wird der alte Meldungstext durch den Standardtext ersetzt.
        if (!own || !String(state.report || '').trim()) state.report = DEFAULT_REPORT;
        state.running = false;
        if (!Array.isArray(state.urls)) state.urls = [];
        state.index = Math.max(0, Math.min(state.urls.length, Number(state.index) || 0));
        state.pendingCount = Math.max(0, Math.min(5, Number(state.pendingCount) || 0));
        // Nach einem Neuladen ist das Google-Formular leer: URLs müssen erneut eingetragen werden.
        if (state.phase === 'urls_filled') state.phase = 'ready';
        resume = state.autoResume === true && !state.paused && state.phase === 'ready' && state.index < state.urls.length;
        state.autoResume = false;
        $('brand').value = state.brand || DEFAULT_BRAND;
        $('ownedSite').value = state.ownedSite || '';
        $('category').value = state.category || DEFAULT_CATEGORY;
        $('report').value = state.report;
        $('details').value = state.details || '';
        $('autosend').checked = state.autosend === true;
        $('batchSize').value = String(Math.max(1, Math.min(5, Number(state.batchSize) || 5)));
        $('urls').value = state.urlsText || '';
        $('pause').textContent = state.paused ? 'Fortsetzen' : 'Pause';
        if (state.phase === 'await_manual_submit') setStatus('Ein Stapel war vorbereitet. Hast du ihn bereits selbst abgesendet, drücke „Abgeschickt – nächsten Stapel freigeben“. Andernfalls „Automatisch vorbereiten“ drücken – derselbe Stapel wird erneut eingetragen.', 'warn');
        else if (state.phase === 'complete') setStatus('Alle URLs dieser Liste sind bearbeitet.');
        else if (state.phase !== 'idle') setStatus('Einstellungen und Fortschritt wiederhergestellt. Klicke „Automatisch vorbereiten“, um den aktuellen Schritt fortzusetzen.');
      }
      await persist();
      updateCount();
      setProgress();
    } catch (error) {
      setStatus('Gespeicherte Einstellungen konnten nicht geladen werden: ' + error.message, 'error');
      return;
    }
    if (resume) {
      setStatus('Neuer Bericht geöffnet. Kurze Pause, dann wird automatisch vorbereitet …');
      await humanSleep(4000, 7000);
      autoPrepare();
    }
  })();

  let submitErrorShown = false;
  function detectSubmitError() {
    if (submitErrorShown) return;
    const texts = [...document.querySelectorAll('[role="alert"],[aria-live="assertive"]')]
      .filter(el => !inPanel(el) && visible(el))
      .map(el => (el.innerText || '').replace(/\s+/g, ' ').trim());
    if (/fehler beim einreichen|beim senden des formulars ist ein fehler/i.test(texts.join(' '))) {
      submitErrorShown = true;
      setStatus('Google hat die Meldung abgelehnt: „Fehler beim Einreichen“. Das passiert meist, wenn zu viele Meldungen in kurzer Zeit abgesendet wurden. Nicht „Abgeschickt“ drücken! Warte 10–15 Minuten, prüfe die Felder und klicke dann erneut auf „Senden“.', 'error');
    }
  }
  let autoSendBusy = false;
  let autoSendDoneForBatch = false;
  let autoConfirmBusy = false;
  // Wie in der früheren funktionierenden Fassung: Der Senden-Knopf kann auch
  // ein span oder a sein – deshalb werden alle drei Elementtypen durchsucht.
  const findSendButton = () =>
    [...document.querySelectorAll('button, span, a')]
      .filter(el => !inPanel(el) && visible(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true')
      .find(el => (el.innerText || '').toLowerCase().includes('senden'));
  async function autoSendWhenReady() {
    if (!state.autosend || state.phase !== 'await_manual_submit' || autoSendBusy || state.paused) return;
    if (submitErrorShown || autoSendDoneForBatch) return;
    if (captchaVisible()) return;
    if (!findSendButton()) return;
    autoSendBusy = true;
    setStatus('Automatik: „Senden“ wird in einigen Sekunden geklickt. Solltest du noch etwas ändern wollen, jetzt tun.', 'warn');
    await humanSleep(5000, 9000);
    if (state.paused || captchaVisible() || submitErrorShown) { autoSendBusy = false; return; }
    const send = findSendButton();
    if (send) {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      await humanSleep(250, 600);
      await clickElement(send);
    }
    autoSendDoneForBatch = true;
    autoSendBusy = false;
    setStatus('„Senden“ wurde automatisch geklickt. Es wird auf die Bestätigung von Google gewartet …', 'warn');
  }

  // Nach Googles Bestätigung („Fertig“-Knopf oder Erfolgsmeldung) den Stapel
  // automatisch als erledigt werten und den nächsten Bericht vorbereiten.
  async function autoConfirmAfterSend() {
    // Greift auch, wenn du selbst auf „Senden“ gedrückt hast – entscheidend ist
    // nur, dass Google die Bestätigung („Fertig“-Knopf oder Erfolgsmeldung) zeigt.
    if (!state.autosend || autoSendBusy || autoConfirmBusy || state.paused) return;
    if (state.phase !== 'await_manual_submit') return;
    const fBtn = [...document.querySelectorAll('button, span, a')]
      .filter(el => !inPanel(el) && visible(el))
      .find(el => (el.innerText || '').toLowerCase().includes('fertig'));
    const success = /nutzerbericht zur suchqualität eingereicht|wir haben ihre einreichung erhalten|verlinkende website|linkziel|meldung (wurde )?(gesendet|eingereicht|übermittelt)|danke für deine meldung|report (has been )?submitted|thank you for (your )?(report|submission)/i.test(norm(document.body?.innerText || ''));
    if (!fBtn && !success) return;
    autoConfirmBusy = true;
    if (fBtn) { clickElement(fBtn); await sleep(1500); }
    state.index = Math.min(state.urls.length, state.index + state.pendingCount);
    state.pendingCount = 0;
    state.phase = state.index >= state.urls.length ? 'complete' : 'ready';
    state.autoResume = state.phase === 'ready' && !state.paused;
    await persist();
    if (state.phase === 'complete') {
      setStatus('Alle URLs dieser Liste sind bearbeitet.', '');
      return;
    }
    setStatus('Meldung erfolgreich. Nächster Stapel wird vorbereitet …');
    location.assign(location.origin + location.pathname + location.search);
  }

  setInterval(() => { if (captchaVisible()) pauseForCaptcha(); detectSubmitError(); autoSendWhenReady(); autoConfirmAfterSend(); }, 1200);
})();

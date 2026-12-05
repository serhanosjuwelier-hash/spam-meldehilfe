let session = null;
let running = false;
const activeTabs = new Map();

const PAGE_DELAY_MS = 4000;
const TAB_DELAY_MS = 2500;
const AFTER_SEARCH_DELAY_MS = 2500;
const SETTINGS_KEY = "googleUrlFinderSettings";

function publicSession() {
  return {
    target: session?.target || "",
    keyword: session?.keyword || "",
    tabCount: session?.tabCount || 0,
    pagesPerTab: session?.pagesPerTab || 0,
    humanLevel: session?.humanLevel || "medium",
    handleCookieBanner: session?.handleCookieBanner !== false,
    randomUserAgent: session?.randomUserAgent !== false,
    simulateReading: session?.simulateReading !== false,
    clickFoundResult: session?.clickFoundResult !== false,
    postVisitScroll: session?.postVisitScroll !== false,
    postClickEnabled: session?.postClickEnabled === true,
    postClickText: session?.postClickText || "",
    results: session?.results || [],
    running
  };
}

async function save() {
  await chrome.storage.local.set({ finderSession: publicSession() });
}

function send() {
  chrome.runtime.sendMessage({ type: "finderState", session: publicSession() }).catch(() => {});
}

function makeSearchUrl(keyword, page) {
  const u = new URL("https://www.google.de/search");
  u.searchParams.set("hl", "de");
  u.searchParams.set("q", keyword);
  u.searchParams.set("num", "10");
  u.searchParams.set("start", String(page * 10));
  u.searchParams.set("filter", "0");
  return u.href;
}

function normalizeUrl(s) {
  try { return new URL(s.trim()).href; }
  catch (_) { return String(s).trim(); }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function randomDelay(minMs, maxMs) {
  return sleep(minMs + Math.floor(Math.random() * (maxMs - minMs + 1)));
}

function getHumanDelays(level) {
  switch (level) {
    case "high": return { typing: [120, 250], scroll: [300, 500], click: [400, 800], read: [2000, 5000], page: [5000, 8000] };
    case "medium": return { typing: [70, 160], scroll: [200, 350], click: [250, 500], read: [1000, 3000], page: [3000, 5000] };
    case "low": return { typing: [40, 100], scroll: [150, 250], click: [150, 300], read: [500, 1500], page: [2000, 3500] };
    default: return { typing: [70, 160], scroll: [200, 350], click: [250, 500], read: [1000, 3000], page: [3000, 5000] };
  }
}

async function waitForComplete(tabId, timeoutMs = 25000) {
  const current = await chrome.tabs.get(tabId).catch(() => null);
  if (!current) return false;
  if (current.status === "complete") return true;

  return new Promise(resolve => {
    let finished = false;
    const done = (ok) => {
      if (finished) return;
      finished = true;
      chrome.tabs.onUpdated.removeListener(listener);
      clearTimeout(timer);
      resolve(ok);
    };
    const listener = (id, changeInfo) => {
      if (id === tabId && changeInfo.status === "complete") done(true);
    };
    const timer = setTimeout(() => done(false), timeoutMs);
    chrome.tabs.onUpdated.addListener(listener);
  });
}

async function typeSearchIntoGoogle(tabId, keyword, delays) {
  try {
    const result = await chrome.scripting.executeScript({
      target: { tabId },
      args: [keyword, delays.typing[0], delays.typing[1]],
      func: async (keywordValue, minDelay, maxDelay) => {
        const keyword = String(keywordValue || "").trim();

        const input = document.querySelector(
          'textarea[name="q"], input[name="q"], textarea[aria-label*="Suche"], input[aria-label*="Suche"]'
        );

        if (!input) {
          return { ok: false, reason: "Google-Suchfeld nicht gefunden" };
        }

        input.focus();
        await new Promise(r => setTimeout(r, 100 + Math.random() * 200));

        const setter =
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set ||
          Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;

        if (setter) setter.call(input, "");
        else input.value = "";

        input.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise(r => setTimeout(r, 50 + Math.random() * 100));

        for (const char of keyword) {
          const charCode = char === " " ? "Space" : char;
          input.dispatchEvent(new KeyboardEvent("keydown", { key: char, code: charCode, bubbles: true }));

          const nextValue = String(input.value || "") + char;
          if (setter) setter.call(input, nextValue);
          else input.value = nextValue;

          input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: char }));
          input.dispatchEvent(new KeyboardEvent("keyup", { key: char, code: charCode, bubbles: true }));

          await new Promise(resolve => setTimeout(resolve, minDelay + Math.floor(Math.random() * (maxDelay - minDelay + 1))));
        }

        input.dispatchEvent(new Event("change", { bubbles: true }));
        await new Promise(r => setTimeout(r, 100 + Math.random() * 200));

        const form = input.closest("form");
        if (form) {
          if (form.requestSubmit) form.requestSubmit();
          else form.submit();
          return { ok: true, method: "form", typedCharacters: keyword.length };
        }

        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", which: 13, keyCode: 13, bubbles: true }));
        input.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", which: 13, keyCode: 13, bubbles: true }));
        return { ok: true, method: "enter", typedCharacters: keyword.length };
      }
    });

    return result?.[0]?.result || { ok: false, reason: "Kein Ergebnis vom Suchfeld" };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

async function handleCookieBanner(tabId, delays) {
  try {
    const result = await chrome.scripting.executeScript({
      target: { tabId },
      args: [delays.click[0], delays.click[1]],
      func: async (minClick, maxClick) => {
        const selectors = [
          'button[aria-label*="Alle akzeptieren"]',
          'button[aria-label*="Accept all"]',
          'button:contains("Alle akzeptieren")',
          'button:contains("Accept all")',
          'button:contains("Ich stimme zu")',
          'button:contains("I agree")',
          'button:contains("Zustimmen")',
          'button:contains("Agree")',
          '[id*="accept"]',
          '[id*="consent"] button',
          '.cookie-banner button',
          '#L2AGLb',
          'button[jsname="tWT92d"]'
        ];

        for (const selector of selectors) {
          try {
            const btn = document.querySelector(selector);
            if (btn && btn.offsetParent !== null) {
              btn.scrollIntoView({ block: "center", behavior: "smooth" });
              await new Promise(r => setTimeout(r, 300 + Math.random() * 300));
              btn.click();
              return { ok: true, selector };
            }
          } catch (_) {}
        }

        const buttons = [...document.querySelectorAll('button, [role="button"]')];
        for (const btn of buttons) {
          const text = (btn.innerText || btn.textContent || "").toLowerCase();
          if (/(alle akzeptieren|accept all|ich stimme zu|i agree|zustimmen|agree|einverstanden)/.test(text)) {
            if (btn.offsetParent !== null) {
              btn.scrollIntoView({ block: "center", behavior: "smooth" });
              await new Promise(r => setTimeout(r, 300 + Math.random() * 300));
              btn.click();
              return { ok: true, selector: "text-match" };
            }
          }
        }
        return { ok: false, reason: "Kein Cookie-Banner gefunden" };
      }
    });
    return result?.[0]?.result || { ok: false };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

async function openAndStartGoogle(tabId, keyword, delays, handleCookie) {
  const home = await chrome.tabs.update(tabId, { url: "https://www.google.de/", active: true }).catch(() => null);
  if (!home) return { ok: false, reason: "Google-Tab konnte nicht geladen werden" };

  const loaded = await waitForComplete(tabId);
  await randomDelay(800, 1500);

  let typed = false;
  if (loaded) {
    if (handleCookie) {
      await handleCookieBanner(tabId, delays);
      await randomDelay(500, 1000);
    }
    const typedResult = await typeSearchIntoGoogle(tabId, keyword, delays);
    typed = !!typedResult?.ok;
  }

  if (!typed) {
    await chrome.tabs.update(tabId, { url: makeSearchUrl(keyword, 0) }).catch(() => null);
  }

  await waitForComplete(tabId);
  await randomDelay(AFTER_SEARCH_DELAY_MS, AFTER_SEARCH_DELAY_MS + 1000);
  return { ok: true, typed };
}

async function scanGoogle(tabId, target) {
  try {
    const response = await chrome.scripting.executeScript({
      target: { tabId },
      args: [target],
      func: (targetValue) => {
        function unwrap(raw) {
          let href = raw;
          for (let i = 0; i < 4; i++) {
            try {
              const u = new URL(href);
              const host = u.hostname.toLowerCase();
              if ((host === "google.com" || host === "www.google.com" || host === "google.de" || host === "www.google.de") &&
                (u.pathname === "/url" || u.pathname === "/searchurl")) {
                const q = u.searchParams.get("q") || u.searchParams.get("url") || u.searchParams.get("u");
                if (q) { href = decodeURIComponent(q); continue; }
              }
            } catch (_) { }
            break;
          }
          return href;
        }

        const target = targetValue.trim();
        const candidates = [];
        const seen = new Set();

        for (const a of document.querySelectorAll("a[href]")) {
          const href = unwrap(a.href || a.getAttribute("href") || "");
          if (!href || !/^https?:/i.test(href)) continue;
          if (seen.has(href)) continue;
          seen.add(href);
          const h3 = a.querySelector("h3");
          candidates.push({
            url: href,
            title: (h3?.innerText || "").trim(),
            text: (a.innerText || a.textContent || "").trim()
          });
        }

        function getOrganicResults() {
          const blocks = [];
          const seenBlocks = new Set();
          const selectors = [
            'div.tF2Cxc',
            'div.MjjYud',
            '[data-snhf]',
            'div.yuRUbf'
          ];

          for (const selector of selectors) {
            for (const el of document.querySelectorAll(selector)) {
              const h3 = el.querySelector('h3');
              if (!h3) continue;
              let block = el;
              const outer = el.closest('div.tF2Cxc');
              if (outer && outer.querySelector('h3')) block = outer;
              if (seenBlocks.has(block)) continue;
              seenBlocks.add(block);
              blocks.push(block);
            }
          }

          if (!blocks.length) {
            for (const h3 of document.querySelectorAll('h3')) {
              let block = h3.closest('div.MjjYud, div.tF2Cxc, [data-snhf], a');
              if (!block) block = h3.parentElement;
              if (!block || seenBlocks.has(block)) continue;
              seenBlocks.add(block);
              blocks.push(block);
            }
          }
          return blocks;
        }

        function exact(found, wanted) {
          try { return new URL(found).href === new URL(wanted).href; }
          catch (_) { return found === wanted; }
        }

        let match = candidates.find(x => exact(x.url, target));
        let matchType = match ? "Exakte URL" : "";

        if (!match) {
          try {
            const wanted = new URL(target);
            match = candidates.find(x => {
              try {
                const u = new URL(x.url);
                return u.hostname.toLowerCase() === wanted.hostname.toLowerCase() &&
                  u.pathname === wanted.pathname &&
                  u.search === wanted.search &&
                  u.hash === wanted.hash;
              } catch (_) { return false; }
            });
            if (match) matchType = "Host/Pfad/Parameter";
          } catch (_) { }
        }

        let organicPosition = 0;
        if (match) {
          const organicResults = getOrganicResults();
          for (let i = 0; i < organicResults.length; i++) {
            const block = organicResults[i];
            const links = [...block.querySelectorAll('a[href]')];
            const hasMatch = links.some(a => {
              const href = unwrap(a.href || a.getAttribute('href') || "");
              return href && exact(href, target);
            });
            if (hasMatch) {
              organicPosition = i + 1;
              break;
            }
          }

          if (!organicPosition) {
            const resultLinks = [];
            const seenUrls = new Set();
            for (const h3 of document.querySelectorAll('h3')) {
              const a = h3.closest('a') || h3.querySelector('a');
              if (!a) continue;
              const href = unwrap(a.href || a.getAttribute('href') || "");
              if (!href || !/^https?:/i.test(href) || seenUrls.has(href)) continue;
              seenUrls.add(href);
              resultLinks.push(href);
            }
            const pos = resultLinks.findIndex(href => exact(href, target));
            if (pos >= 0) organicPosition = pos + 1;
          }
        }

        let next = "";
        const links = [...document.querySelectorAll('a[href]')];
        for (const a of links) {
          const text = (a.innerText || a.textContent || "").trim().toLowerCase();
          const aria = (a.getAttribute("aria-label") || "").toLowerCase();
          const label = `${text} ${aria}`;
          if (label.includes("weiter") || label.includes("next")) {
            if (a.href) { next = a.href; break; }
          }
        }

        return { match: match || null, matchType, count: candidates.length, next, organicPosition };
      }
    });
    return response?.[0]?.result || { match: null, next: "" };
  } catch (e) {
    return { error: e.message };
  }
}

async function humanClick(tabId, target, delays, simulateReading) {
  try {
    const response = await chrome.scripting.executeScript({
      target: { tabId },
      args: [target, delays.click[0], delays.click[1], simulateReading],
      func: async (targetValue, minClick, maxClick, doReading) => {
        function unwrap(raw) {
          let href = raw;
          for (let i = 0; i < 4; i++) {
            try {
              const u = new URL(href);
              const host = u.hostname.toLowerCase();
              if ((host === "google.com" || host === "www.google.com" || host === "google.de" || host === "www.google.de") &&
                (u.pathname === "/url" || u.pathname === "/searchurl")) {
                const q = u.searchParams.get("q") || u.searchParams.get("url") || u.searchParams.get("u");
                if (q) { href = decodeURIComponent(q); continue; }
              }
            } catch (_) { }
            break;
          }
          return href;
        }

        function sameUrl(found, wanted) {
          try { return new URL(found).href === new URL(wanted).href; }
          catch (_) { return String(found) === String(wanted); }
        }

        const target = String(targetValue || "").trim();

        let targetLink = null;
        for (const a of document.querySelectorAll('a[href]')) {
          const raw = a.href || a.getAttribute('href') || "";
          const href = unwrap(raw);
          if (!href || !/^https?:/i.test(href)) continue;
          if (sameUrl(href, target)) {
            targetLink = a;
            break;
          }
        }

        if (!targetLink) {
          try {
            const wanted = new URL(target);
            for (const a of document.querySelectorAll('a[href]')) {
              const href = unwrap(a.href || a.getAttribute('href') || "");
              if (!href || !/^https?:/i.test(href)) continue;
              try {
                const u = new URL(href);
                if (u.hostname.toLowerCase() === wanted.hostname.toLowerCase() &&
                  u.pathname === wanted.pathname &&
                  u.search === wanted.search &&
                  u.hash === wanted.hash) {
                  targetLink = a;
                  break;
                }
              } catch (_) { }
            }
          } catch (_) { }
        }

        if (!targetLink) {
          return { ok: false, reason: "Google-Ergebnislink nicht gefunden" };
        }

        targetLink.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
        await new Promise(r => setTimeout(r, 300 + Math.random() * 400));

        if (doReading) {
          const rect = targetLink.getBoundingClientRect();
          const startX = window.innerWidth * 0.1 + Math.random() * window.innerWidth * 0.8;
          const startY = window.innerHeight * 0.1 + Math.random() * window.innerHeight * 0.8;
          const endX = rect.left + rect.width / 2;
          const endY = rect.top + rect.height / 2;

          const steps = 10 + Math.floor(Math.random() * 10);
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
            const x = startX + (endX - startX) * ease;
            const y = startY + (endY - startY) * ease;
            targetLink.dispatchEvent(new MouseEvent("mousemove", {
              clientX: x, clientY: y, bubbles: true, cancelable: true, view: window
            }));
            await new Promise(r => setTimeout(r, 20 + Math.random() * 30));
          }

          await new Promise(r => setTimeout(r, 500 + Math.random() * 1000));

          targetLink.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, cancelable: true, view: window }));
          await new Promise(r => setTimeout(r, 50 + Math.random() * 100));
          targetLink.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true, cancelable: true, view: window }));
          await new Promise(r => setTimeout(r, 50 + Math.random() * 100));
          targetLink.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, view: window }));
          await new Promise(r => setTimeout(r, minClick + Math.floor(Math.random() * (maxClick - minClick + 1))));
          targetLink.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, view: window }));
          targetLink.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
        } else {
          targetLink.click();
        }

        return {
          ok: true,
          url: unwrap(targetLink.href || targetLink.getAttribute('href') || ""),
          text: (targetLink.innerText || targetLink.textContent || "").trim(),
          trusted: false
        };
      }
    });
    return response?.[0]?.result || { ok: false, reason: "Kein Klick-Ergebnis" };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

async function humanScroll(tabId, delays, simulateReading) {
  try {
    const response = await chrome.scripting.executeScript({
      target: { tabId },
      args: [delays.scroll[0], delays.scroll[1], simulateReading],
      func: async (minScroll, maxScroll, doReading) => {
        const maxScrollPx = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        if (maxScrollPx === 0) return { ok: true, scrolled: 0 };

        const steps = 5 + Math.floor(Math.random() * 3);
        let lastY = 0;

        for (let i = 1; i <= steps; i++) {
          const targetY = Math.round(maxScrollPx * (i / steps));
          window.scrollTo({ top: targetY, behavior: "smooth" });
          await new Promise(r => setTimeout(r, minScroll + Math.floor(Math.random() * (maxScroll - minScroll + 1))));

          if (doReading && i > 1 && Math.random() < 0.3) {
            await new Promise(r => setTimeout(r, 500 + Math.random() * 1500));
            window.scrollTo({ top: lastY, behavior: "smooth" });
            await new Promise(r => setTimeout(r, minScroll + Math.floor(Math.random() * (maxScroll - minScroll + 1))));
            window.scrollTo({ top: targetY, behavior: "smooth" });
          }
          lastY = targetY;
        }

        window.scrollTo({ top: 0, behavior: "smooth" });
        await new Promise(r => setTimeout(r, minScroll + Math.floor(Math.random() * (maxScroll - minScroll + 1))));
        return { ok: true, scrolled: steps };
      }
    });
    return response?.[0]?.result || { ok: false };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

async function clickNextGooglePage(tabId, delays) {
  try {
    const response = await chrome.scripting.executeScript({
      target: { tabId },
      args: [delays.click[0], delays.click[1]],
      func: async (minClick, maxClick) => {
        const selectors = [
          "a#pnnext",
          'a[aria-label="Nächste Seite"]',
          'a[aria-label*="Nächste"]',
          'a[aria-label*="Next"]'
        ];

        let next = null;
        for (const selector of selectors) {
          next = document.querySelector(selector);
          if (next) break;
        }

        if (!next) {
          next = [...document.querySelectorAll("a[href]")].find(a => {
            const text = (a.innerText || a.textContent || "").trim();
            return /^(Nächste|Next)$/i.test(text);
          });
        }

        if (!next) {
          return { ok: false, reason: "Nächste Google-Seite nicht gefunden" };
        }

        next.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
        await new Promise(r => setTimeout(r, 300 + Math.random() * 400));

        await new Promise(r => setTimeout(r, minClick + Math.floor(Math.random() * (maxClick - minClick + 1))));
        next.click();
        return { ok: true };
      }
    });
    return response?.[0]?.result || { ok: false };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

async function runTab(tabNumber) {
  const result = session.results[tabNumber - 1];
  result.tabNumber = tabNumber;
  result.status = "Google wird geöffnet…";
  result.error = "";
  await save();
  send();

  let tab = null;
  let keepTabOpen = false;
  const delays = getHumanDelays(session.humanLevel);

  try {
    tab = await chrome.tabs.create({ url: "https://www.google.de/", active: tabNumber === 1 });
    activeTabs.set(tab.id, tabNumber);
    result.browserTabId = tab.id;

    const started = await openAndStartGoogle(tab.id, session.keyword, delays, session.handleCookieBanner);
    if (!started.ok) throw new Error(started.reason || "Google konnte nicht gestartet werden");

    for (let page = 0; page < session.pagesPerTab && running; page++) {
      const current = await chrome.tabs.get(tab.id).catch(() => null);
      if (!current?.id) break;

      result.pagesChecked = page + 1;
      result.status = `Google Seite ${page + 1} wird geprüft…`;
      await save();
      send();

      if (session.simulateReading && page > 0) {
        await humanScroll(tab.id, delays, true);
        await randomDelay(delays.read[0], delays.read[1]);
      }

      let scan = await scanGoogle(tab.id, session.target);

      if (scan.error) {
        result.error = scan.error;
        result.status = `Ladefehler auf Seite ${page + 1} – wird erneut geladen…`;
        await save();
        send();
        await chrome.tabs.reload(tab.id).catch(() => null);
        await waitForComplete(tab.id);
        await randomDelay(1500, 2500);
        scan = await scanGoogle(tab.id, session.target);
      }

      if (scan.match) {
        result.found = true;
        result.foundUrl = scan.match.url;
        result.foundTitle = scan.match.title || scan.match.text || "";
        result.foundPage = page + 1;
        result.matchType = scan.matchType;
        result.foundPosition = Number(scan.organicPosition) || 0;
        result.status = result.foundPosition ? `GEFUNDEN – Platz ${result.foundPosition}` : "GEFUNDEN";
        await save();
        send();

        if (session.clickFoundResult) {
          const click = await humanClick(tab.id, session.target, delays, session.simulateReading);
          if (click.ok) {
            result.clicked = true;
            result.status = result.foundPosition ? `GEKLICKT – Platz ${result.foundPosition}` : "GEKLICKT";
            keepTabOpen = true;
            await save();
            send();
            await randomDelay(3000, 5000);
            if (session.postVisitScroll || (session.postClickEnabled && session.postClickText)) {
              result.status = (result.foundPosition ? `GEKLICKT – Platz ${result.foundPosition}` : "GEKLICKT") + " · Zielseite wird besucht …";
              await save();
              send();
              const visit = await postVisitTarget(tab.id, delays, session);
              if (visit?.clicked) {
                result.status = `GEKLICKT – Platz ${result.foundPosition || 0} · Zielseite gelesen, „${visit.clickedText}“ angeklickt`;
              } else if (visit?.reason) {
                result.status = `GEKLICKT – Platz ${result.foundPosition || 0} · Zielseite besucht (${visit.reason})`;
              } else if (visit?.error) {
                result.error = visit.error;
              }
              await save();
              send();
              await randomDelay(2000, 4000);
            }
          } else {
            result.status = `Treffer gefunden – Klick fehlgeschlagen`;
            result.error = click.reason || "Klick fehlgeschlagen";
            await save();
            send();
          }
        }
        break;
      }

      result.status = `Seite ${page + 1} geprüft – nicht gefunden`;
      await save();
      send();

      if (page + 1 >= session.pagesPerTab) break;

      await humanScroll(tab.id, delays, session.simulateReading);
      await randomDelay(delays.page[0], delays.page[1]);

      const nextClick = await clickNextGooglePage(tab.id, delays);

      if (nextClick.ok) {
        await waitForComplete(tab.id);
      } else {
        await chrome.tabs.update(tab.id, {
          url: makeSearchUrl(session.keyword, page + 1),
          active: tabNumber === 1
        });
        await waitForComplete(tab.id);
      }

      await randomDelay(1500, 2500);
    }

    if (!result.found && !result.clicked && result.status !== "GEFUNDEN" && !result.status.startsWith("Fehler") && result.status !== "Gestoppt") {
      result.status = running ? "Nicht gefunden" : "Gestoppt";
    }
    if (result.clicked) {
      result.status = result.foundPosition ? `GEKLICKT – Platz ${result.foundPosition}` : "GEKLICKT";
    } else if (result.found && result.status.startsWith("Treffer gefunden")) {
      result.status = result.foundPosition ? `GEFUNDEN – Platz ${result.foundPosition}` : "GEFUNDEN";
    }
  } catch (e) {
    result.status = "Fehler";
    result.error = String(e);
  } finally {
    activeTabs.delete(tab?.id);
    if (tab?.id && !keepTabOpen) await chrome.tabs.remove(tab.id).catch(() => {});
    await save();
    send();
  }
}

// Nach dem Klick auf das Google-Ergebnis: Auf der Zielseite wie ein Mensch
// hoch und runter scrollen und – falls gewünscht – einen angegebenen
// Button/Link (per Text oder Adressbestandteil) menschlich anklicken.
async function postVisitTarget(tabId, delays, session) {
  try {
    await waitForComplete(tabId, 15000);
    await randomDelay(delays.read[0], delays.read[1]);
    const response = await chrome.scripting.executeScript({
      target: { tabId },
      args: [
        session.postVisitScroll !== false,
        session.postClickEnabled === true,
        String(session.postClickText || "").trim(),
        delays.scroll[0], delays.scroll[1],
        delays.click[0], delays.click[1]
      ],
      func: async (doScroll, doClick, clickText, minScroll, maxScroll, minClick, maxClick) => {
        const out = { scrolled: false, clicked: false, clickedText: "", url: location.href };
        const pause = (a, b) => new Promise(r => setTimeout(r, a + Math.random() * (b - a)));

        if (doScroll) {
          const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          if (maxScroll > 0) {
            const steps = 4 + Math.floor(Math.random() * 4);
            for (let i = 1; i <= steps; i++) {
              const targetY = Math.round(maxScroll * (i / steps));
              window.scrollTo({ top: targetY, behavior: "smooth" });
              await pause(minScroll, maxScroll);
              if (Math.random() < 0.35) {
                window.scrollTo({ top: Math.max(0, targetY - 200 - Math.random() * 300), behavior: "smooth" });
                await pause(700, 1800);
                window.scrollTo({ top: targetY, behavior: "smooth" });
                await pause(minScroll, maxScroll);
              }
            }
            out.scrolled = true;
          }
        }

        if (doClick && clickText) {
          const wanted = clickText.toLowerCase();
          const candidates = [...document.querySelectorAll("a[href], button, [role=\"button\"]")]
            .filter(el => el.offsetParent !== null);
          const score = el => {
            const text = String(el.innerText || el.textContent || "").toLowerCase().trim();
            const href = String(el.getAttribute("href") || "").toLowerCase();
            if (text.includes(wanted)) return 3;
            if (href.includes(wanted)) return 2;
            return 0;
          };
          let best = null;
          let bestScore = 0;
          for (const el of candidates) {
            const s = score(el);
            if (s > bestScore) { best = el; bestScore = s; }
          }
          if (best) {
            best.scrollIntoView({ block: "center", behavior: "smooth" });
            await pause(400, 900);
            const rect = best.getBoundingClientRect();
            const startX = window.innerWidth * 0.15 + Math.random() * window.innerWidth * 0.7;
            const startY = window.innerHeight * 0.15 + Math.random() * window.innerHeight * 0.7;
            const endX = rect.left + rect.width / 2 + (Math.random() - 0.5) * 6;
            const endY = rect.top + rect.height / 2 + (Math.random() - 0.5) * 6;
            const steps = 10 + Math.floor(Math.random() * 8);
            for (let i = 0; i <= steps; i++) {
              const t = i / steps;
              const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
              const x = startX + (endX - startX) * ease;
              const y = startY + (endY - startY) * ease;
              best.dispatchEvent(new MouseEvent("mousemove", { clientX: x, clientY: y, bubbles: true, cancelable: true, view: window }));
              await pause(15, 40);
            }
            await pause(minClick * 0.5, maxClick * 0.5);
            best.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, cancelable: true, view: window }));
            await pause(30, 80);
            best.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, view: window }));
            await pause(40, 120);
            best.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, view: window }));
            best.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
            out.clicked = true;
            out.clickedText = String(best.innerText || best.textContent || "").trim().slice(0, 80);
          } else {
            out.reason = "Kein Button/Link mit diesem Text gefunden";
          }
        }
        return out;
      }
    });
    return response?.[0]?.result || { error: "Kein Ergebnis von der Zielseite" };
  } catch (e) {
    return { error: e.message };
  }
}

async function launchSession(target, keyword, tabCount, pagesPerTab, humanLevel, handleCookieBanner, randomUserAgent, simulateReading, clickFoundResult, postVisitScroll, postClickEnabled, postClickText) {
  if (running) return { ok: false, error: "Es läuft bereits eine Suche." };

  running = true;
  session = {
    target: normalizeUrl(target),
    keyword: String(keyword || "").trim(),
    tabCount: Math.max(1, Math.min(50, Number(tabCount) || 3)),
    pagesPerTab: Math.max(1, Math.min(10, Number(pagesPerTab) || 3)),
    humanLevel: humanLevel || "medium",
    handleCookieBanner: handleCookieBanner !== false,
    randomUserAgent: randomUserAgent !== false,
    simulateReading: simulateReading !== false,
    clickFoundResult: clickFoundResult !== false,
    postVisitScroll: postVisitScroll !== false,
    postClickEnabled: postClickEnabled === true,
    postClickText: String(postClickText || "").trim(),
    results: []
  };

  for (let i = 1; i <= session.tabCount; i++) {
    session.results.push({
      tabNumber: i, pagesChecked: 0, found: false, clicked: false, foundUrl: "", foundTitle: "", foundPage: 0, foundPosition: 0,
      status: "Wartet…", error: ""
    });
  }

  await chrome.storage.local.set({
    [SETTINGS_KEY]: {
      target: session.target, keyword: session.keyword,
      tabCount: session.tabCount, pagesPerTab: session.pagesPerTab,
      humanLevel: session.humanLevel, handleCookieBanner: session.handleCookieBanner,
      randomUserAgent: session.randomUserAgent, simulateReading: session.simulateReading,
      clickFoundResult: session.clickFoundResult,
      postVisitScroll: session.postVisitScroll, postClickEnabled: session.postClickEnabled,
      postClickText: session.postClickText
    },
    finderSession: publicSession()
  });

  await chrome.tabs.create({ url: chrome.runtime.getURL("results.html"), active: true });

  for (let i = 0; i < session.results.length && running; i++) {
    if (i > 0) await randomDelay(TAB_DELAY_MS, TAB_DELAY_MS + 1000);
    await runTab(i + 1);
  }

  running = false;
  await save();
  send();
  return { ok: true };
}

async function repeatLastSearch() {
  const x = await chrome.storage.local.get([SETTINGS_KEY, "finderSession"]);
  const s = x[SETTINGS_KEY] || x.finderSession;
  if (!s?.target || !s?.keyword) return { ok: false, error: "Keine gespeicherte Suche vorhanden." };
  return launchSession(s.target, s.keyword, s.tabCount, s.pagesPerTab, s.humanLevel, s.handleCookieBanner, s.randomUserAgent, s.simulateReading, s.clickFoundResult, s.postVisitScroll, s.postClickEnabled, s.postClickText);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "startSearch") {
    launchSession(msg.target, msg.keyword, msg.tabCount, msg.pagesPerTab, msg.humanLevel, msg.handleCookieBanner, msg.randomUserAgent, msg.simulateReading, msg.clickFoundResult, msg.postVisitScroll, msg.postClickEnabled, msg.postClickText).then(sendResponse);
    return true;
  }
  if (msg?.type === "repeatLastSearch") {
    repeatLastSearch().then(sendResponse);
    return true;
  }
  if (msg?.type === "stopSearch") {
    running = false;
    for (const [tabId] of activeTabs) chrome.tabs.remove(tabId).catch(() => {});
    activeTabs.clear();
    if (session) {
      for (const r of session.results) {
        if (r.status === "Läuft…" || r.status?.startsWith("Google Seite") || r.status?.startsWith("Seite") || r.status === "Google wird geöffnet…") r.status = "Gestoppt";
      }
    }
    save().then(() => { send(); sendResponse({ ok: true }); });
    return true;
  }
  if (msg?.type === "clearSearch") {
    running = false;
    for (const [tabId] of activeTabs) chrome.tabs.remove(tabId).catch(() => {});
    activeTabs.clear();
    session = null;
    chrome.storage.local.remove(["finderSession"]).then(() => sendResponse({ ok: true }));
    return true;
  }
});
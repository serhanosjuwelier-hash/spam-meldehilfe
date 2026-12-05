(() => {
  if (window.__googleInteractionDemoInstalled) return;
  window.__googleInteractionDemoInstalled = true;

  let paused = false;
  let stopped = false;
  let cursor = null;
  let label = null;
  let activeRun = false;
  let pointerX = Math.round(innerWidth * 0.72);
  let pointerY = Math.round(innerHeight * 0.78);

  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const rand = (min, max) => min + Math.random() * (max - min);
  const randInt = (min, max) => Math.floor(rand(min, max + 1));

  async function controlledWait(ms) {
    let elapsed = 0;
    while (elapsed < ms) {
      if (stopped) throw new Error('Demo angehalten.');
      if (paused) {
        await delay(100);
        continue;
      }
      const step = Math.min(100, ms - elapsed);
      await delay(step);
      elapsed += step;
    }
  }

  const humanSleep = (minMs, maxMs) => controlledWait(Math.round(rand(minMs, maxMs)));

  function showCursor() {
    if (cursor) return;
    const badge = document.createElement('div');
    badge.textContent = 'KI-DEMO · SIMULIERTER ZEIGER';
    Object.assign(badge.style, {
      position: 'fixed', right: '16px', top: '16px', zIndex: '2147483647',
      padding: '7px 11px', borderRadius: '20px', background: '#153a70',
      color: '#fff', font: '12px/1.2 Arial,sans-serif', letterSpacing: '.3px',
      boxShadow: '0 2px 12px rgba(0,0,0,.25)', pointerEvents: 'none'
    });
    const dot = document.createElement('div');
    Object.assign(dot.style, {
      position: 'fixed', left: `${pointerX}px`,
      top: `${pointerY}px`, width: '18px', height: '18px',
      borderRadius: '50%', background: '#ffcf33', border: '3px solid #172554',
      boxShadow: '0 2px 8px rgba(0,0,0,.45)', zIndex: '2147483647',
      transform: 'translate(-50%,-50%)', pointerEvents: 'none',
      transition: 'left 90ms linear, top 90ms linear'
    });
    document.documentElement.append(badge, dot);
    label = badge;
    cursor = dot;
  }

  const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  async function humanMouseMove(x, y) {
    showCursor();
    if (stopped) throw new Error('Demo angehalten.');
    const startX = pointerX;
    const startY = pointerY;
    const targetX = Math.max(8, Math.min(innerWidth - 8, x + rand(-6, 6)));
    const targetY = Math.max(8, Math.min(innerHeight - 8, y + rand(-5, 5)));
    const distance = Math.hypot(targetX - startX, targetY - startY);
    const steps = Math.max(12, Math.min(26, Math.round(distance / 28) + randInt(8, 14)));
    const ctrlX = startX + (targetX - startX) * 0.5 + rand(-70, 70);
    const ctrlY = startY + (targetY - startY) * 0.5 + rand(-70, 70);
    for (let i = 1; i <= steps; i++) {
      if (stopped) throw new Error('Demo angehalten.');
      const t = easeInOut(i / steps);
      const u = 1 - t;
      const bx = u * u * startX + 2 * u * t * ctrlX + t * t * targetX;
      const by = u * u * startY + 2 * u * t * ctrlY + t * t * targetY;
      pointerX = Math.round(bx);
      pointerY = Math.round(by);
      cursor.style.left = `${pointerX}px`;
      cursor.style.top = `${pointerY}px`;
      document.dispatchEvent(new MouseEvent('mousemove', {
        view: window, bubbles: true, cancelable: true,
        clientX: pointerX, clientY: pointerY
      }));
      await controlledWait(rand(10, 28));
    }
  }

  async function blinkClick() {
    if (!cursor) return;
    const ring = document.createElement('div');
    Object.assign(ring.style, {
      position: 'fixed', left: `${pointerX}px`, top: `${pointerY}px`, width: '34px', height: '34px',
      border: '3px solid #ff8a00', borderRadius: '50%', zIndex: '2147483646',
      transform: 'translate(-50%,-50%)', pointerEvents: 'none', opacity: '1',
      transition: 'transform 350ms ease, opacity 350ms ease'
    });
    document.documentElement.append(ring);
    requestAnimationFrame(() => { ring.style.transform = 'translate(-50%,-50%) scale(1.6)'; ring.style.opacity = '0'; });
    await controlledWait(380);
    ring.remove();
  }

  async function clickElement(element) {
    const rect = element.getBoundingClientRect();
    await humanMouseMove(rect.left + rect.width / 2, rect.top + rect.height / 2);
    await humanSleep(120, 320);
    const opts = {
      view: window, bubbles: true, cancelable: true,
      clientX: pointerX, clientY: pointerY, buttons: 1
    };
    element.dispatchEvent(new MouseEvent('mouseover', opts));
    element.dispatchEvent(new MouseEvent('mouseenter', opts));
    element.focus?.();
    await humanSleep(60, 180);
    element.dispatchEvent(new MouseEvent('mousedown', opts));
    await humanSleep(70, 170);
    element.dispatchEvent(new MouseEvent('mouseup', { ...opts, buttons: 0 }));
    element.dispatchEvent(new MouseEvent('click', { ...opts, buttons: 0 }));
    await blinkClick();
  }

  function findSearchInput() {
    return document.querySelector('#sb_form_q, input[name="q"], textarea[name="q"]');
  }

  async function waitForSearchInput() {
    for (let attempt = 0; attempt < 40; attempt++) {
      if (stopped) throw new Error('Demo angehalten.');
      const input = findSearchInput();
      if (input) return input;
      await controlledWait(250);
    }
    throw new Error('Das Google-Suchfeld wurde nicht gefunden.');
  }

  async function typeLikeHuman(input, term) {
    const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const valueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;

    const setValue = value => {
      if (valueSetter) valueSetter.call(input, value); else input.value = value;
      input.dispatchEvent(new InputEvent('input', {
        bubbles: true, inputType: 'insertText', data: value.slice(-1) || null
      }));
    };

    for (const character of term) {
      if (stopped) throw new Error('Demo angehalten.');

      if (Math.random() < 0.02 && character !== ' ') {
        const wrong = String.fromCharCode(character.charCodeAt(0) + randInt(1, 2));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: wrong, bubbles: true }));
        setValue(input.value + wrong);
        input.dispatchEvent(new KeyboardEvent('keyup', { key: wrong, bubbles: true }));
        await humanSleep(220, 480);
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
        setValue(input.value.slice(0, -1));
        input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Backspace', bubbles: true }));
        await humanSleep(90, 200);
      }

      input.dispatchEvent(new KeyboardEvent('keydown', { key: character, bubbles: true }));
      setValue(input.value + character);
      input.dispatchEvent(new KeyboardEvent('keyup', { key: character, bubbles: true }));

      if (character === ' ') {
        await humanSleep(90, 240);
      } else if (/[.,!?-]/.test(character)) {
        await humanSleep(120, 280);
      } else if (Math.random() < 0.03) {
        await humanSleep(300, 900);
      } else {
        await humanSleep(55, 165);
      }
    }
  }

  async function typeSearch(term) {
    if (activeRun) return;
    activeRun = true;
    stopped = false;
    try {
      showCursor();
      const input = await waitForSearchInput();
      await humanSleep(900, 2100);
      await clickElement(input);
      input.focus();

      const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const valueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
      if (valueSetter) valueSetter.call(input, ''); else input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));

      await humanSleep(400, 1100);
      await typeLikeHuman(input, term);

      await humanSleep(600, 1500);
      // Explicitly mark the transition before navigating. requestSubmit() can
      // be intercepted by Google's own page scripts and occasionally leave the
      // demo on the home page; direct navigation makes the next phase reliable.
      await chrome.runtime.sendMessage({ type: 'demo:submitted' });
      await controlledWait(250);
      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(term)}`;
      window.location.assign(searchUrl);
    } catch (error) {
      if (!stopped) await chrome.runtime.sendMessage({ type: 'demo:error', message: error.message });
    } finally {
      activeRun = false;
    }
  }

  function findMatchingLink(match) {
    const needle = String(match || '').toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/+$/, '');
    if (!needle) return null;
    return [...document.querySelectorAll('a[href]')].find(a => {
      if (a.offsetParent === null && a.getClientRects().length === 0) return false;
      const href = String(a.href || '').toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '');
      return href.includes(needle);
    }) || null;
  }

  async function scrollResults(clickLinkText = '') {
    if (activeRun) return;
    activeRun = true;
    stopped = false;
    try {
      showCursor();
      await humanSleep(1400, 3200);
      const steps = randInt(4, 7);
      for (let i = 0; i < steps; i++) {
        if (stopped) throw new Error('Demo angehalten.');
        await humanMouseMove(Math.round(innerWidth * rand(0.68, 0.9)), Math.round(innerHeight * rand(0.55, 0.8)));
        await blinkClick();
        if (Math.random() < 0.35 && i > 0) {
          window.scrollBy({ top: -randInt(80, 220), left: 0, behavior: 'smooth' });
          await humanSleep(900, 1900);
          await humanMouseMove(Math.round(innerWidth * rand(0.6, 0.85)), Math.round(innerHeight * rand(0.5, 0.75)));
        }
        window.scrollBy({ top: randInt(160, 420), left: 0, behavior: 'smooth' });
        document.dispatchEvent(new WheelEvent('wheel', {
          view: window, bubbles: true, cancelable: true,
          clientX: pointerX, clientY: pointerY, deltaY: randInt(160, 420)
        }));
        await humanSleep(950, 2300);
      }
      await humanSleep(700, 1600);

      if (clickLinkText) {
        const link = findMatchingLink(clickLinkText);
        if (link) {
          // Mark the run as finished before navigating away, so the next run
          // is scheduled even though the click changes the page.
          await chrome.runtime.sendMessage({ type: 'demo:finished' });
          await humanSleep(1500, 3500);
          await clickElement(link);
          return;
        }
      }

      await chrome.runtime.sendMessage({ type: 'demo:finished' });
    } catch (error) {
      if (!stopped) await chrome.runtime.sendMessage({ type: 'demo:error', message: error.message });
    } finally {
      activeRun = false;
    }
  }

  chrome.runtime.onMessage.addListener(message => {
    if (message.action === 'startSearch') void typeSearch(String(message.term || ''));
    if (message.action === 'scrollResults') void scrollResults(String(message.clickLink || ''));
    if (message.action === 'pause') paused = true;
    if (message.action === 'resume') paused = false;
    if (message.action === 'stop') {
      stopped = true;
      paused = false;
      if (label) label.textContent = 'KI-DEMO · ANGEHALTEN';
    }
  });
})();

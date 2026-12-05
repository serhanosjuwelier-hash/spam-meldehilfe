// inject.js - Wird in Google-Seiten injiziert für erweiterte Mensch-Simulation
// Diese Datei wird über web_accessible_resources verfügbar gemacht

(function() {
  'use strict';

  // Verhindert mehrfaches Injizieren
  if (window.__humanSimulationInjected) return;
  window.__humanSimulationInjected = true;

  // Menschliche Maus-Bewegungs-Funktionen (Bezier-Kurven)
  window.humanMouse = {
    // Bezier-Kurve für natürliche Mausbewegungen
    bezier: function(startX, startY, endX, endY, steps = 20) {
      const points = [];
      const cp1x = startX + (endX - startX) * (0.3 + Math.random() * 0.4);
      const cp1y = startY + (endY - startY) * (0.3 + Math.random() * 0.4);
      const cp2x = startX + (endX - startX) * (0.6 + Math.random() * 0.3);
      const cp2y = startY + (endY - startY) * (0.6 + Math.random() * 0.3);

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const mt = 1 - t;
        const x = mt*mt*mt*startX + 3*mt*mt*t*cp1x + 3*mt*t*t*cp2x + t*t*t*endX;
        const y = mt*mt*mt*startY + 3*mt*mt*t*cp1y + 3*mt*t*t*cp2y + t*t*t*endY;
        points.push({ x, y });
      }
      return points;
    },

    // Bewegt Maus menschlich zu Element
    moveToElement: async function(element, options = {}) {
      const {
        steps = 15 + Math.floor(Math.random() * 10),
        minDelay = 15,
        maxDelay = 35,
        jitter = 2
      } = options;

      const rect = element.getBoundingClientRect();
      const endX = rect.left + rect.width / 2 + (Math.random() - 0.5) * jitter;
      const endY = rect.top + rect.height / 2 + (Math.random() - 0.5) * jitter;

      // Startposition: zufällig irgendwo im Viewport
      const startX = window.innerWidth * 0.1 + Math.random() * window.innerWidth * 0.8;
      const startY = window.innerHeight * 0.1 + Math.random() * window.innerHeight * 0.8;

      const path = this.bezier(startX, startY, endX, endY, steps);

      for (const point of path) {
        element.dispatchEvent(new MouseEvent('mousemove', {
          clientX: point.x,
          clientY: point.y,
          bubbles: true,
          cancelable: true,
          view: window
        }));
        await new Promise(r => setTimeout(r, minDelay + Math.random() * (maxDelay - minDelay)));
      }

      return { x: endX, y: endY };
    },

    // Menschlicher Klick mit Vor-/Nach-Zögern
    humanClick: async function(element, options = {}) {
      const {
        preClickDelay = 100 + Math.random() * 200,
        clickDuration = 50 + Math.random() * 100,
        postClickDelay = 100 + Math.random() * 200
      } = options;

      await new Promise(r => setTimeout(r, preClickDelay));

      element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true, view: window }));
      await new Promise(r => setTimeout(r, 30 + Math.random() * 50));
      element.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, cancelable: true, view: window }));
      await new Promise(r => setTimeout(r, 30 + Math.random() * 50));
      element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
      await new Promise(r => setTimeout(r, clickDuration));
      element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));

      await new Promise(r => setTimeout(r, postClickDelay));
    }
  };

  // Menschliches Scrollen mit Pausen und "Lesen"
  window.humanScroll = {
    scrollToBottom: async function(options = {}) {
      const {
        steps = 5 + Math.floor(Math.random() * 3),
        minDelay = 200,
        maxDelay = 400,
        readingProbability = 0.3,
        readingMinDelay = 800,
        readingMaxDelay = 2000
      } = options;

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScroll === 0) return;

      let lastY = 0;

      for (let i = 1; i <= steps; i++) {
        const targetY = Math.round(maxScroll * (i / steps));
        window.scrollTo({ top: targetY, behavior: 'smooth' });
        await new Promise(r => setTimeout(r, minDelay + Math.random() * (maxDelay - minDelay)));

        // Simuliere "Lesen": manchmal zurückscrollen, verweilen, wieder runter
        if (Math.random() < readingProbability && i > 1) {
          await new Promise(r => setTimeout(r, readingMinDelay + Math.random() * (readingMaxDelay - readingMinDelay)));
          window.scrollTo({ top: lastY, behavior: 'smooth' });
          await new Promise(r => setTimeout(r, minDelay + Math.random() * (maxDelay - minDelay)));
          window.scrollTo({ top: targetY, behavior: 'smooth' });
        }
        lastY = targetY;
      }

      // Am Ende wieder nach oben
      window.scrollTo({ top: 0, behavior: 'smooth' });
      await new Promise(r => setTimeout(r, minDelay + Math.random() * (maxDelay - minDelay)));
    },

    scrollToElement: async function(element, options = {}) {
      const { minDelay = 300, maxDelay = 500 } = options;
      element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
      await new Promise(r => setTimeout(r, minDelay + Math.random() * (maxDelay - minDelay)));
    }
  };

  // Menschliches Tippen
  window.humanType = {
    typeInto: async function(input, text, options = {}) {
      const {
        minDelay = 60,
        maxDelay = 180,
        mistakeProbability = 0.02,
        correctionDelay = 200
      } = options;

      input.focus();
      await new Promise(r => setTimeout(r, 100 + Math.random() * 200));

      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set ||
                     Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;

      if (setter) setter.call(input, '');
      else input.value = '';

      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 50 + Math.random() * 100));

      for (const char of text) {
        // Gelegentlicher Tippfehler
        if (Math.random() < mistakeProbability && char !== ' ') {
          const wrongChar = String.fromCharCode(char.charCodeAt(0) + (Math.random() > 0.5 ? 1 : -1));
          input.dispatchEvent(new KeyboardEvent('keydown', { key: wrongChar, bubbles: true }));
          const wrongValue = input.value + wrongChar;
          if (setter) setter.call(input, wrongValue);
          else input.value = wrongValue;
          input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: wrongChar }));
          input.dispatchEvent(new KeyboardEvent('keyup', { key: wrongChar, bubbles: true }));
          await new Promise(r => setTimeout(r, correctionDelay));

          // Korrektur mit Backspace
          input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', bubbles: true }));
          input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }));
          const correctedValue = input.value.slice(0, -1);
          if (setter) setter.call(input, correctedValue);
          else input.value = correctedValue;
          input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Backspace', code: 'Backspace', bubbles: true }));
          await new Promise(r => setTimeout(r, correctionDelay));
        }

        // Richtiges Zeichen
        const charCode = char === ' ' ? 'Space' : char;
        input.dispatchEvent(new KeyboardEvent('keydown', { key: char, code: charCode, bubbles: true }));
        const nextValue = input.value + char;
        if (setter) setter.call(input, nextValue);
        else input.value = nextValue;
        input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: char }));
        input.dispatchEvent(new KeyboardEvent('keyup', { key: char, code: charCode, bubbles: true }));

        await new Promise(r => setTimeout(r, minDelay + Math.random() * (maxDelay - minDelay)));
      }

      input.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 100 + Math.random() * 200));

      // Formular absenden
      const form = input.closest('form');
      if (form) {
        if (form.requestSubmit) form.requestSubmit();
        else form.submit();
      } else {
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', which: 13, keyCode: 13, bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', which: 13, keyCode: 13, bubbles: true }));
      }
    }
  };

  // Cookie-Banner automatisch erkennen und wegklicken
  window.cookieBanner = {
    dismiss: async function() {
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
            await window.humanScroll.scrollToElement(btn);
            await window.humanMouse.humanClick(btn);
            return true;
          }
        } catch (_) {}
      }

      // Fallback: Text-Suche in Buttons
      const buttons = [...document.querySelectorAll('button, [role="button"]')];
      for (const btn of buttons) {
        const text = (btn.innerText || btn.textContent || '').toLowerCase();
        if (/(alle akzeptieren|accept all|ich stimme zu|i agree|zustimmen|agree|einverstanden|akzeptieren)/.test(text)) {
          if (btn.offsetParent !== null) {
            await window.humanScroll.scrollToElement(btn);
            await window.humanMouse.humanClick(btn);
            return true;
          }
        }
      }
      return false;
    }
  };

  // Signalisiert Bereitschaft
  console.log('[Human Simulation] Injected and ready');
})();
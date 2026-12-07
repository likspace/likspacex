(function () {
  'use strict';

  var PRESETS = [10, 15, 18, 20];
  var COPY = {
    bill: {
      invalid: 'That doesn’t look like an amount. 这不像金额。',
      negative: 'The bill can’t be negative. 金额不能为负。',
      range: 'Keep the bill under $1,000,000. 账单请小于一百万美元。'
    },
    tip: {
      invalid: 'Enter a tip percentage. 请输入小费比例。',
      negative: 'Tip can’t be negative. 小费不能为负。',
      range: 'Use a tip from 0 to 100. 比例请在 0 到 100。'
    },
    people: {
      invalid: 'Enter how many people. 请输入人数。',
      negative: 'At least one person. 至少一个人。',
      range: 'Use 1 to 100 people. 请填 1 到 100 人。',
      whole: 'People should be a whole number. 人数要是整数。'
    }
  };

  var billEl = document.getElementById('bill');
  var tipEl = document.getElementById('tip');
  var peopleEl = document.getElementById('people');
  var decBtn = document.getElementById('people-dec');
  var incBtn = document.getElementById('people-inc');
  var tipButtons = Array.prototype.slice.call(document.querySelectorAll('.tip-btn'));
  var lantern = document.getElementById('lantern');
  var seal = document.getElementById('seal');
  var billError = document.getElementById('bill-error');
  var tipError = document.getElementById('tip-error');
  var peopleError = document.getElementById('people-error');
  var eachAmount = document.getElementById('each-amount');
  var tipAmount = document.getElementById('tip-amount');
  var totalAmount = document.getElementById('total-amount');
  var splitMeta = document.getElementById('split-meta');
  var formula = document.getElementById('formula');
  var roundNote = document.getElementById('round-note');
  var moodEl = document.getElementById('mood');

  var lastGlowPercent = null;
  var lastSeal = null;
  var formatCents = globalThis.LanternTab.formatCents;

  function setMessage(el, message) {
    var next = message || '';
    if (el.textContent !== next) el.textContent = next;
    el.hidden = !next;
  }

  function setMoney(el, cents) {
    var text = cents == null ? '—' : formatCents(cents);
    if (el.textContent !== text) {
      el.textContent = text;
      if (text !== '—') {
        el.classList.remove('tick');
        void el.offsetWidth;
        el.classList.add('tick');
      }
    }
    el.classList.toggle('is-empty', text === '—');
  }

  function moodFor(result) {
    if (!result.ok) {
      if (result.errors.bill || result.errors.tipPercent || result.errors.people) {
        return 'Check the numbers. 请核对数字。';
      }
      if (result.parsed.billCents == null) return 'The lantern is waiting. 灯笼在等一张账单。';
      if (result.parsed.tipPercent == null) return 'Choose how bright. 选一个亮度。';
      return 'How many people? 这一桌几位？';
    }
    var p = result.tipPercent;
    if (p <= 0) return 'A quiet table. 灯还没点。';
    if (p < 12) return 'A small flame. 一点火苗。';
    if (p < 16) return 'A fair glow. 亮度刚好。';
    if (p < 20) return 'The table is warm. 这一桌很暖。';
    if (p === 20) return 'A bright lantern. 灯笼很亮。';
    return 'The lantern is blazing. 灯笼亮透了。';
  }

  function sealFor(result) {
    if (!result.ok || result.tipPercent <= 0) return '分';
    if (result.tipPercent >= 20) return '豪';
    if (result.tipPercent >= 18) return '暖';
    if (result.tipPercent >= 15) return '正';
    return '谢';
  }

  function syncPresets() {
    var raw = tipEl.value.trim();
    if (raw.charAt(raw.length - 1) === '%') raw = raw.slice(0, -1).trim();
    var value = Number(raw);
    var matched = raw !== '' && Number.isFinite(value);
    tipButtons.forEach(function (btn) {
      var on = matched && Number(btn.getAttribute('data-tip')) === value;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function syncStepper(result) {
    var n = result.parsed.people;
    decBtn.disabled = n != null && n <= 1;
    incBtn.disabled = n != null && n >= 100;
  }

  function paintGlow(percent) {
    var glow = percent == null ? 0.08 : Math.min(Math.max(percent, 0) / 25, 1);
    document.documentElement.style.setProperty('--glow', String(Math.round(glow * 1000) / 1000));
    if (lastGlowPercent !== null && percent !== lastGlowPercent) {
      lantern.classList.remove('flare');
      void lantern.offsetWidth;
      lantern.classList.add('flare');
    }
    lastGlowPercent = percent;
  }

  function paintSeal(next) {
    if (seal.textContent !== next) {
      seal.textContent = next;
      if (lastSeal !== null) {
        seal.classList.remove('stamp');
        void seal.offsetWidth;
        seal.classList.add('stamp');
      }
    }
    lastSeal = next;
  }

  function remember(result) {
    try {
      if (!result.ok) {
        if (location.hash) history.replaceState(null, '', location.pathname + location.search);
        return;
      }
      var next = '#' + [billEl.value.trim(), tipEl.value.trim(), peopleEl.value.trim()].map(encodeURIComponent).join('/');
      if (location.hash !== next) history.replaceState(null, '', next);
    } catch (err) {
      /* file:// may refuse history updates; the totals still stand. */
    }
  }

  function render() {
    var result = globalThis.LanternTab.calculateTip({
      bill: billEl.value,
      tipPercent: tipEl.value,
      people: peopleEl.value
    });

    setMessage(billError, result.errors.bill ? COPY.bill[result.errors.bill] : '');
    setMessage(tipError, result.errors.tipPercent ? COPY.tip[result.errors.tipPercent] : '');
    setMessage(peopleError, result.errors.people ? COPY.people[result.errors.people] : '');
    billEl.setAttribute('aria-invalid', result.errors.bill ? 'true' : 'false');
    tipEl.setAttribute('aria-invalid', result.errors.tipPercent ? 'true' : 'false');
    peopleEl.setAttribute('aria-invalid', result.errors.people ? 'true' : 'false');

    syncPresets();
    syncStepper(result);
    paintGlow(result.parsed.tipPercent);
    paintSeal(sealFor(result));
    moodEl.textContent = moodFor(result);

    if (!result.ok) {
      setMoney(eachAmount, null);
      setMoney(tipAmount, null);
      setMoney(totalAmount, null);
      splitMeta.textContent = '—';
      formula.hidden = true;
      formula.textContent = '';
      roundNote.hidden = true;
      remember(result);
      return;
    }

    setMoney(eachAmount, result.perPersonCents);
    setMoney(tipAmount, result.tipCents);
    setMoney(totalAmount, result.totalCents);
    splitMeta.textContent = result.people === 1
      ? '1 person · 一人付'
      : result.people + ' people · ' + result.people + ' 人各付';
    formula.hidden = false;
    formula.textContent = '(' + formatCents(result.billCents) + ' + ' + formatCents(result.tipCents) + ') ÷ ' + result.people;
    roundNote.hidden = result.totalCents % result.people === 0;
    remember(result);
  }

  function step(delta) {
    var current = Number(peopleEl.value.trim());
    var valid = Number.isInteger(current) && current >= 1 && current <= 100;
    var next = valid ? Math.min(100, Math.max(1, current + delta)) : 1;
    peopleEl.value = String(next);
    render();
  }

  function applyHash() {
    var raw = location.hash.replace(/^#/, '');
    if (!raw) return;
    var decoded;
    try {
      decoded = decodeURIComponent(raw);
    } catch (err) {
      return;
    }
    var parts = decoded.split('/');
    if (parts.length !== 3) return;
    billEl.value = parts[0].slice(0, 16);
    tipEl.value = parts[1].slice(0, 8);
    peopleEl.value = parts[2].slice(0, 6);
  }

  document.getElementById('tab-form').addEventListener('submit', function (event) {
    event.preventDefault();
  });
  billEl.addEventListener('input', render);
  tipEl.addEventListener('input', render);
  peopleEl.addEventListener('input', render);
  decBtn.addEventListener('click', function () { step(-1); });
  incBtn.addEventListener('click', function () { step(1); });
  tipButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      tipEl.value = btn.getAttribute('data-tip');
      render();
    });
  });

  window.addEventListener('hashchange', function () {
    applyHash();
    render();
  });

  applyHash();
  render();
})();

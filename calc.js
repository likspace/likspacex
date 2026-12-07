/*
 * Lantern Tab money math.
 * Amounts are integer cents. Percents are integer hundredths of a percent
 * (15% is 1500). Rounding is half up, and it stays in integer arithmetic.
 */
(function (root, factory) {
  'use strict';

  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LanternTab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MAX_BILL_CENTS = 99999999;
  var MAX_PEOPLE = 100;

  function roundDiv(numerator, denominator) {
    var q = Math.floor(numerator / denominator);
    var r = numerator % denominator;
    if (r * 2 >= denominator) return q + 1;
    return q;
  }

  function parseMoney(raw) {
    if (raw === null || raw === undefined) return { empty: true };
    var s = String(raw).trim();
    if (s === '' || s === '$') return { empty: true };
    if (s.charAt(0) === '$') s = s.slice(1).trim();
    if (s === '') return { empty: true };
    if (s.charAt(0) === '-') return { error: 'negative' };
    if (s.indexOf(',') !== -1) {
      if (!/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) return { error: 'invalid' };
      s = s.replace(/,/g, '');
    }
    if (!/^\d*\.?\d*$/.test(s) || s === '.' || s === '') return { error: 'invalid' };

    var parts = s.split('.');
    var whole = parts[0] === '' ? '0' : parts[0].replace(/^0+(?=\d)/, '');
    var frac = parts[1] || '';
    if (whole.length > 6) return { error: 'range' };

    var cents = Number(whole) * 100;
    if (frac.length > 0 && frac.length <= 2) {
      cents += Number(frac.padEnd(2, '0'));
    } else if (frac.length > 2) {
      cents += Number(frac.slice(0, 2));
      if (frac.charAt(2) >= '5') cents += 1;
    }
    if (!Number.isSafeInteger(cents) || cents > MAX_BILL_CENTS) return { error: 'range' };
    return { valueCents: cents };
  }

  function parsePercent(raw) {
    if (raw === null || raw === undefined) return { empty: true };
    var s = String(raw).trim();
    if (s.charAt(s.length - 1) === '%') s = s.slice(0, -1).trim();
    if (s === '') return { empty: true };
    if (s.charAt(0) === '-') return { error: 'negative' };
    if (!/^\d*\.?\d*$/.test(s) || s === '.' || s === '') return { error: 'invalid' };

    var parts = s.split('.');
    var frac = parts[1] || '';
    if (frac.length > 2) return { error: 'invalid' };
    var whole = parts[0] === '' ? '0' : parts[0].replace(/^0+(?=\d)/, '');
    if (whole.length > 3) return { error: 'range' };

    var hundredths = Number(whole) * 100 + (frac === '' ? 0 : Number(frac.padEnd(2, '0')));
    if (hundredths > 10000) return { error: 'range' };
    return { value: hundredths / 100, hundredths: hundredths };
  }

  function parsePeople(raw) {
    if (raw === null || raw === undefined) return { empty: true };
    var s = String(raw).trim();
    if (s === '') return { empty: true };
    if (s.charAt(0) === '-') return { error: 'negative' };
    if (!/^\d+(\.\d+)?$/.test(s)) return { error: 'invalid' };

    var parts = s.split('.');
    var frac = parts[1] || '';
    if (frac && !/^0+$/.test(frac)) return { error: 'whole' };
    var whole = parts[0].replace(/^0+(?=\d)/, '');
    if (whole.length > 3) return { error: 'range' };
    var n = Number(whole);
    if (n < 1 || n > MAX_PEOPLE) return { error: 'range' };
    return { value: n };
  }

  function calculateTip(input) {
    var source = input || {};
    var bill = parseMoney(source.bill);
    var tip = parsePercent(source.tipPercent);
    var people = parsePeople(source.people);
    var errors = {};

    if (bill.error) errors.bill = bill.error;
    if (tip.error) errors.tipPercent = tip.error;
    if (people.error) errors.people = people.error;

    var parsed = {
      billCents: bill.valueCents == null ? null : bill.valueCents,
      tipPercent: tip.value == null ? null : tip.value,
      people: people.value == null ? null : people.value
    };

    var anyError = Object.keys(errors).length > 0;
    var anyEmpty = Boolean(bill.empty || tip.empty || people.empty);
    if (anyError || anyEmpty) {
      return {
        ok: false,
        incomplete: !anyError && anyEmpty,
        errors: errors,
        parsed: parsed
      };
    }

    var tipCents = roundDiv(bill.valueCents * tip.hundredths, 10000);
    var totalCents = bill.valueCents + tipCents;
    var perPersonCents = roundDiv(totalCents, people.value);

    return {
      ok: true,
      incomplete: false,
      errors: {},
      parsed: parsed,
      billCents: bill.valueCents,
      tipPercent: tip.value,
      people: people.value,
      tipCents: tipCents,
      totalCents: totalCents,
      perPersonCents: perPersonCents
    };
  }

  function formatCents(cents) {
    if (typeof cents !== 'number' || !Number.isInteger(cents)) {
      throw new TypeError('formatCents expects an integer number of cents');
    }
    var negative = cents < 0;
    var abs = Math.abs(cents);
    var dollars = Math.floor(abs / 100);
    var rem = abs % 100;
    var grouped = String(dollars).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (negative ? '-$' : '$') + grouped + '.' + String(rem).padStart(2, '0');
  }

  return {
    calculateTip: calculateTip,
    formatCents: formatCents
  };
});

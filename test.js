/*
 * Lightweight checks for Lantern Tab. Run from the repo root:
 *   node test.js
 */
'use strict';

var assert = require('node:assert/strict');
var lantern = require('./calc.js');
var calculateTip = lantern.calculateTip;
var formatCents = lantern.formatCents;

var passed = 0;
var failed = 0;

function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('ok  ' + name);
  } catch (err) {
    failed += 1;
    console.error('not ok  ' + name);
    console.error(err && err.stack ? err.stack : err);
  }
}

function expectOk(input, expected) {
  var result = calculateTip(input);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.incomplete, false);
  assert.deepEqual(result.errors, {});
  assert.equal(result.billCents, expected.billCents);
  assert.equal(result.tipCents, expected.tipCents);
  assert.equal(result.totalCents, expected.totalCents);
  assert.equal(result.perPersonCents, expected.perPersonCents);
  assert.equal(result.people, expected.people);
  return result;
}

function expectFail(input, expected) {
  var result = calculateTip(input);
  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.incomplete, expected.incomplete);
  assert.deepEqual(result.errors, expected.errors);
  return result;
}

check('15% of $100 for one person', function () {
  expectOk(
    { bill: '100', tipPercent: '15', people: '1' },
    { billCents: 10000, tipCents: 1500, totalCents: 11500, perPersonCents: 11500, people: 1 }
  );
});

check('18% of $86.40 split three ways', function () {
  var result = expectOk(
    { bill: '86.40', tipPercent: '18', people: '3' },
    { billCents: 8640, tipCents: 1555, totalCents: 10195, perPersonCents: 3398, people: 3 }
  );
  assert.equal(formatCents(result.tipCents), '$15.55');
  assert.equal(formatCents(result.totalCents), '$101.95');
  assert.equal(formatCents(result.perPersonCents), '$33.98');
  assert.notEqual(result.totalCents % result.people, 0);
});

check('10% of $50 split three ways rounds the share half up', function () {
  expectOk(
    { bill: '50', tipPercent: 10, people: 3 },
    { billCents: 5000, tipCents: 500, totalCents: 5500, perPersonCents: 1833, people: 3 }
  );
});

check('12.5% of $80 split two ways', function () {
  expectOk(
    { bill: '80', tipPercent: '12.5', people: '2' },
    { billCents: 8000, tipCents: 1000, totalCents: 9000, perPersonCents: 4500, people: 2 }
  );
});

check('a zero tip leaves the bill unchanged', function () {
  expectOk(
    { bill: '42.50', tipPercent: '0', people: '2' },
    { billCents: 4250, tipCents: 0, totalCents: 4250, perPersonCents: 2125, people: 2 }
  );
});

check('100% tip doubles the bill', function () {
  expectOk(
    { bill: '18', tipPercent: '100%', people: '1' },
    { billCents: 1800, tipCents: 1800, totalCents: 3600, perPersonCents: 3600, people: 1 }
  );
});

check('a half cent of tip rounds half up', function () {
  expectOk(
    { bill: '0.01', tipPercent: '50', people: '1' },
    { billCents: 1, tipCents: 1, totalCents: 2, perPersonCents: 2, people: 1 }
  );
});

check('bill cents round half up before the tip is applied', function () {
  expectOk(
    { bill: '10.005', tipPercent: '0', people: '1' },
    { billCents: 1001, tipCents: 0, totalCents: 1001, perPersonCents: 1001, people: 1 }
  );
  expectOk(
    { bill: '10.004', tipPercent: '0', people: '1' },
    { billCents: 1000, tipCents: 0, totalCents: 1000, perPersonCents: 1000, people: 1 }
  );
});

check('15% of $19.99 rounds the tip half up', function () {
  expectOk(
    { bill: '19.99', tipPercent: '15', people: '1' },
    { billCents: 1999, tipCents: 300, totalCents: 2299, perPersonCents: 2299, people: 1 }
  );
});

check('dollar signs, commas, spaces, and a trailing percent', function () {
  expectOk(
    { bill: ' $1,234.50 ', tipPercent: ' 20 % ', people: '4' },
    { billCents: 123450, tipCents: 24690, totalCents: 148140, perPersonCents: 37035, people: 4 }
  );
});

check('a leading decimal bill is fifty cents', function () {
  expectOk(
    { bill: '.50', tipPercent: '10', people: '1' },
    { billCents: 50, tipCents: 5, totalCents: 55, perPersonCents: 55, people: 1 }
  );
});

check('people written as 2.0 still counts as two', function () {
  expectOk(
    { bill: '10', tipPercent: '10', people: '2.0' },
    { billCents: 1000, tipCents: 100, totalCents: 1100, perPersonCents: 550, people: 2 }
  );
});

check('blank fields are incomplete, not an error', function () {
  expectFail(
    { bill: '', tipPercent: '', people: '' },
    { incomplete: true, errors: {} }
  );
  expectFail(
    { bill: '   ', tipPercent: '15', people: '1' },
    { incomplete: true, errors: {} }
  );
  expectFail({}, { incomplete: true, errors: {} });
  expectFail(null, { incomplete: true, errors: {} });
});

check('negatives are rejected', function () {
  expectFail(
    { bill: '-5', tipPercent: '15', people: '2' },
    { incomplete: false, errors: { bill: 'negative' } }
  );
  expectFail(
    { bill: '20', tipPercent: '-1', people: '2' },
    { incomplete: false, errors: { tipPercent: 'negative' } }
  );
  expectFail(
    { bill: '20', tipPercent: '15', people: '-3' },
    { incomplete: false, errors: { people: 'negative' } }
  );
});

check('a tip over 100 and a bill of a million are out of range', function () {
  expectFail(
    { bill: '20', tipPercent: '100.01', people: '1' },
    { incomplete: false, errors: { tipPercent: 'range' } }
  );
  expectFail(
    { bill: '1000000', tipPercent: '10', people: '1' },
    { incomplete: false, errors: { bill: 'range' } }
  );
  expectOk(
    { bill: '999999.99', tipPercent: '0', people: '1' },
    { billCents: 99999999, tipCents: 0, totalCents: 99999999, perPersonCents: 99999999, people: 1 }
  );
});

check('zero, fractional, and too many people are rejected', function () {
  expectFail(
    { bill: '20', tipPercent: '15', people: '0' },
    { incomplete: false, errors: { people: 'range' } }
  );
  expectFail(
    { bill: '20', tipPercent: '15', people: '101' },
    { incomplete: false, errors: { people: 'range' } }
  );
  expectFail(
    { bill: '20', tipPercent: '15', people: '1.5' },
    { incomplete: false, errors: { people: 'whole' } }
  );
});

check('garbage is invalid, and a hard error is not "incomplete"', function () {
  expectFail(
    { bill: 'abc', tipPercent: '15', people: '2' },
    { incomplete: false, errors: { bill: 'invalid' } }
  );
  expectFail(
    { bill: '12.5.5', tipPercent: 'nope', people: 'lots' },
    { incomplete: false, errors: { bill: 'invalid', tipPercent: 'invalid', people: 'invalid' } }
  );
  var mixed = expectFail(
    { bill: '-5', tipPercent: '', people: '2' },
    { incomplete: false, errors: { bill: 'negative' } }
  );
  assert.equal(mixed.parsed.billCents, null);
  assert.equal(mixed.parsed.tipPercent, null);
  assert.equal(mixed.parsed.people, 2);
});

check('formatCents prints grouped dollars', function () {
  assert.equal(formatCents(0), '$0.00');
  assert.equal(formatCents(1555), '$15.55');
  assert.equal(formatCents(10195), '$101.95');
  assert.equal(formatCents(120000), '$1,200.00');
  assert.equal(formatCents(-5), '-$0.05');
});

check('per-person shares stay within a cent of the total', function () {
  var samples = [
    { bill: '86.40', tipPercent: '18', people: '3' },
    { bill: '19.99', tipPercent: '15', people: '7' },
    { bill: '1', tipPercent: '12.5', people: '3' },
    { bill: '999999.99', tipPercent: '18.5', people: '100' }
  ];
  samples.forEach(function (input) {
    var result = calculateTip(input);
    assert.equal(result.ok, true, JSON.stringify(result));
    var drift = result.perPersonCents * result.people - result.totalCents;
    assert.ok(Math.abs(drift) < result.people, JSON.stringify(result));
  });
});

if (failed > 0) {
  console.error('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(1);
}

console.log('\n' + passed + ' passed');

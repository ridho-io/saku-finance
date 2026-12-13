import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendDigitToExpression,
  appendOperatorToExpression,
  backspaceExpression,
  evaluateExpression,
  formatCalculatorExpression,
  hasCalculatorOperator,
} from './calculator';

test('appendDigitToExpression and appendOperatorToExpression handle numbers and operators cleanly', () => {
  let expr = '';
  expr = appendDigitToExpression(expr, '000'); // ignored on empty
  assert.equal(expr, '');

  expr = appendDigitToExpression(expr, '25000');
  expr = appendOperatorToExpression(expr, '+');
  expr = appendOperatorToExpression(expr, '*'); // replaces trailing '+' cleanly
  assert.equal(expr, '25000*');

  expr = appendDigitToExpression(expr, '2');
  assert.equal(expr, '25000*2');
  assert.equal(hasCalculatorOperator(expr), true);

  expr = backspaceExpression(expr);
  assert.equal(expr, '25000*');

  // Entering 0 after operator works and replaces leading 0 cleanly
  const withZero = appendDigitToExpression('2000/', '0');
  assert.equal(withZero, '2000/0');
  assert.equal(appendDigitToExpression(withZero, '5'), '2000/5');
});

test('evaluateExpression obeys standard operator precedence and rounds to integer Rupiah', () => {
  assert.deepEqual(evaluateExpression('10000+5000*2'), { ok: true, value: 20000 });
  assert.deepEqual(evaluateExpression('50000-15000+5000'), { ok: true, value: 40000 });
  assert.deepEqual(evaluateExpression('100000/4'), { ok: true, value: 25000 });
  assert.deepEqual(evaluateExpression('10000/3'), { ok: true, value: 3333 });
  assert.deepEqual(evaluateExpression('25000+'), { ok: true, value: 25000 });
});

test('evaluateExpression handles division by zero safely', () => {
  const divZero = evaluateExpression('25000/0');
  assert.equal(divZero.ok, false);
  assert.equal(divZero.error, 'Tidak bisa membagi dengan 0');
});

test('formatCalculatorExpression formats operands in id-ID grouping with clean math symbols', () => {
  assert.equal(formatCalculatorExpression('25000+15000*2/3-5000'), '25.000 + 15.000 × 2 ÷ 3 − 5.000');
  assert.equal(formatCalculatorExpression('25000+'), '25.000 + ');
});

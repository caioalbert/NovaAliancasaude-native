const assert = require('node:assert/strict');
const { test } = require('node:test');
const { formatCurrency, formatMonthlyFee, initials, maskCpf } = require('../lib/format.ts');

test('Minha conta aceita mensalidade ausente sem mostrar valor zero ou /mês', () => {
  for (const value of [null, undefined, '', ' ', 'inválido', NaN, Infinity]) {
    assert.equal(formatMonthlyFee(value), 'Não informada');
  }
});

test('Minha conta preserva valores numéricos, inclusive zero e decimal da API', () => {
  assert.equal(formatMonthlyFee(0).replace(/\s/g, ''), 'R$0,00/mês');
  assert.equal(formatMonthlyFee('49.90').replace(/\s/g, ''), 'R$49,90/mês');
  assert.equal(formatCurrency(49.90).replace(/\s/g, ''), 'R$49,90');
});

test('Minha conta tolera campos de identificação ainda indisponíveis', () => {
  assert.equal(initials(undefined), '?');
  assert.equal(initials(null), '?');
  assert.equal(initials('Conta Teste'), 'CT');
  assert.equal(maskCpf(null), 'CPF não informado');
});

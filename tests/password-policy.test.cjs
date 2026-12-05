const assert = require('node:assert/strict');
const { test } = require('node:test');
const { passwordPolicy } = require('../lib/auth/password-policy.ts');

// Same behavior cases as WHITELABEL/tests/customer-password.test.ts.
for (const password of ['caféazul2', 'duas palavras 7', 'Jardim27', 'flor de verão 2026', 'ab1' + 'ç'.repeat(125)]) {
  test(`accepts an accessible personal password (${password.length} chars)`, () => {
    assert.equal(passwordPolicy(password, '52998224725'), null);
    assert.equal(passwordPolicy(password.normalize('NFD'), '52998224725'), null);
  });
}

for (const password of [
  '12345678', '87654321', '11111111', 'somenteletras', 'abcd123', 'abc123  ',
  'Senha123', 'SÉNHA-123!', 'Password123456!', 'qwerty123', 'Abcd1234', 'NovaAliança2026',
  'aaaaaaaa1', 'a1a1a1a1', 'ab12ab12', 'senha52998224725', 'Minha529.982.247-25',
  'uma senha com\ncontrole1', 'a2' + 'b'.repeat(127),
]) {
  test(`rejects a weak or invalid personal password (${password.length} chars)`, () => {
    assert.equal(typeof passwordPolicy(password, '52998224725'), 'string');
  });
}

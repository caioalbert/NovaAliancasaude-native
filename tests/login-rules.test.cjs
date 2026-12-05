const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  INVALID_LOGIN_MESSAGE, COMPLETED_FIRST_ACCESS_MESSAGE, EXPIRED_SETUP_MESSAGE,
  isValidCpf, firstAccessError, authErrorMessage,
} = require('../lib/auth/login-rules.ts');

test('CPF validation accepts formatted documents and rejects incomplete, repeated and wrong check digits', () => {
  assert.equal(isValidCpf('529.982.247-25'), true);
  assert.equal(isValidCpf('52998224725'), true);
  for (const cpf of ['', '5299822472', '11111111111', '00000000000', '52998224726']) {
    assert.equal(isValidCpf(cpf), false);
  }
});

test('first access advances only when the API confirms eligibility', () => {
  assert.equal(firstAccessError({ eligible: true }), null);
  assert.equal(firstAccessError({ eligible: false }), INVALID_LOGIN_MESSAGE);
  assert.equal(firstAccessError({ eligible: false, message: 'Não foi possível iniciar o primeiro acesso. Confira o CPF.' }), INVALID_LOGIN_MESSAGE);
  assert.equal(firstAccessError({ eligible: false, message: COMPLETED_FIRST_ACCESS_MESSAGE }), COMPLETED_FIRST_ACCESS_MESSAGE);
});

for (const stage of ['login', 'first-access']) {
  test(`${stage}: missing CPF and wrong credentials have the same error`, () => {
    for (const status of [400, 401, 404, 422]) {
      assert.equal(authErrorMessage({ status, message: 'CPF ou senha incorreto.' }, stage), INVALID_LOGIN_MESSAGE);
    }
  });

  test(`${stage}: activation, rate limits, timeout and outages keep their own errors`, () => {
    for (const [status, message] of [
      [403, 'Seu cadastro ainda não está ativo.'],
      [408, 'A conexão demorou mais que o esperado. Tente novamente.'],
      [429, 'Muitas tentativas. Tente novamente mais tarde.'],
      [502, 'Não foi possível verificar seu cadastro. Tente novamente.'],
      [503, 'Não foi possível concluir o acesso. Tente novamente em alguns minutos.'],
    ]) assert.equal(authErrorMessage({ status, message }, stage), message);
  });
}

test('a /me failure after valid credentials is not reported as a wrong CPF or password', () => {
  assert.equal(authErrorMessage({ status: 401, message: 'Sessão expirada.', url: 'https://example.test/api/cliente/me' }, 'login'), 'Sessão expirada.');
});

test('expired password setup directs the customer to restart, without asking for an obsolete temporary email password', () => {
  assert.equal(authErrorMessage({ status: 401, message: 'Solicite outra senha temporária.' }, 'password-setup'), EXPIRED_SETUP_MESSAGE);
  const message = 'Essa senha é muito fácil de adivinhar.';
  assert.equal(authErrorMessage({ status: 400, message }, 'password-setup'), message);
});

test('recovery and offline failures are not masked as wrong credentials', () => {
  assert.equal(authErrorMessage({ status: 400, message: 'Informe um CPF válido.' }, 'recovery'), 'Informe um CPF válido.');
  assert.match(authErrorMessage(null, 'login'), /Verifique sua internet/);
  assert.match(authErrorMessage(null, 'first-access'), /Verifique sua internet/);
});

const test = require('node:test');
const assert = require('node:assert');
const { hashPassword, verifyPassword, verifyUsername } = require('../lib/auth.js');

test('hashPassword genera salt:hash y verifyPassword acepta la correcta', () => {
  const stored = hashPassword('clave-larga-123');
  assert.match(stored, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.strictEqual(verifyPassword('clave-larga-123', stored), true);
});

test('verifyPassword rechaza incorrecta y entradas inválidas', () => {
  const stored = hashPassword('clave-larga-123');
  assert.strictEqual(verifyPassword('otra', stored), false);
  assert.strictEqual(verifyPassword('clave-larga-123', ''), false);
  assert.strictEqual(verifyPassword('clave-larga-123', undefined), false);
  assert.strictEqual(verifyPassword(undefined, stored), false);
  assert.strictEqual(verifyPassword('x', 'sin-dos-puntos'), false);
  assert.strictEqual(verifyPassword('x', 'zz:zz'), false);
});

test('mismo password con distinto salt da hashes distintos', () => {
  assert.notStrictEqual(hashPassword('a'), hashPassword('a'));
});

test('verifyUsername acepta solo una coincidencia exacta', () => {
  assert.strictEqual(verifyUsername('gerente.comercial', 'gerente.comercial'), true);
  assert.strictEqual(verifyUsername('Gerente.Comercial', 'gerente.comercial'), false);
  assert.strictEqual(verifyUsername('gerente', 'gerente.comercial'), false);
  assert.strictEqual(verifyUsername('gerente.comercial ', 'gerente.comercial'), false);
});

test('verifyUsername rechaza entradas inválidas sin lanzar', () => {
  assert.strictEqual(verifyUsername(undefined, 'gerente.comercial'), false);
  assert.strictEqual(verifyUsername('gerente.comercial', undefined), false);
  assert.strictEqual(verifyUsername(123, 'gerente.comercial'), false);
});

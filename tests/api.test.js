const test = require('node:test');
const assert = require('node:assert');
const { hashPassword } = require('../lib/auth.js');
const { VALID_CODES } = require('../lib/menu.js');

process.env.ADMIN_USERNAME = 'gerente.comercial';
process.env.ADMIN_PASSWORD_HASH = hashPassword('clave-de-prueba-123');
const login = require('../api/admin-login.js');
const save = require('../api/admin-save.js');

function call(handler, method, body) {
  return new Promise((resolve) => {
    const res = { code: 0, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    handler({ method, body }, res);
  });
}

const cat = c => (c <= 31 ? 'condimentos' : c <= 42 ? 'salsas' : c <= 53 ? 'sacos' : 'conservas');
const products = () => VALID_CODES.map(code => ({ code, name: 'P' + code, presentation: '1 lb', category: cat(code), price: 1, soldOut: false, archived: false, image: `img/${code}.webp` }));
const CREDS = { username: 'gerente.comercial', password: 'clave-de-prueba-123' };

test('login: 405 si no es POST', async () => assert.strictEqual((await call(login, 'GET')).code, 405));
test('login: 401 con usuario o contraseña incorrectos o ausentes', async () => {
  assert.strictEqual((await call(login, 'POST', { username: 'gerente.comercial', password: 'mala' })).code, 401);
  assert.strictEqual((await call(login, 'POST', { username: 'otro', password: 'clave-de-prueba-123' })).code, 401);
  assert.strictEqual((await call(login, 'POST', { password: 'clave-de-prueba-123' })).code, 401);
  assert.strictEqual((await call(login, 'POST', {})).code, 401);
  assert.strictEqual((await call(login, 'POST', 'no-json')).code, 401);
});
test('login: 200 con usuario y contraseña correctos (cuerpo objeto o texto JSON)', async () => {
  assert.strictEqual((await call(login, 'POST', CREDS)).code, 200);
  assert.strictEqual((await call(login, 'POST', JSON.stringify(CREDS))).code, 200);
});
test('login: 401 si el servidor no tiene ADMIN_USERNAME ni ADMIN_PASSWORD_HASH', async () => {
  const savedUser = process.env.ADMIN_USERNAME; const savedHash = process.env.ADMIN_PASSWORD_HASH;
  delete process.env.ADMIN_USERNAME;
  assert.strictEqual((await call(login, 'POST', CREDS)).code, 401);
  process.env.ADMIN_USERNAME = savedUser;
  delete process.env.ADMIN_PASSWORD_HASH;
  assert.strictEqual((await call(login, 'POST', CREDS)).code, 401);
  process.env.ADMIN_PASSWORD_HASH = savedHash;
});

test('save: 405 si no es POST', async () => assert.strictEqual((await call(save, 'GET')).code, 405));
test('save: 400 sin usuario/contraseña, 401 con credenciales incorrectas', async () => {
  assert.strictEqual((await call(save, 'POST', { products: products() })).code, 400);
  assert.strictEqual((await call(save, 'POST', Object.assign({ products: products() }, CREDS, { password: 'mala' }))).code, 401);
  assert.strictEqual((await call(save, 'POST', Object.assign({ products: products() }, CREDS, { username: 'otro' }))).code, 401);
});
test('save: 400 con menú inválido aunque las credenciales sean correctas', async () => {
  const r = await call(save, 'POST', Object.assign({ products: [] }, CREDS));
  assert.strictEqual(r.code, 400);
  const bad = products(); bad[0].price = -5;
  assert.strictEqual((await call(save, 'POST', Object.assign({ products: bad }, CREDS))).code, 400);
});
test('save: 200 con credenciales y menú válidos (sin llegar a escribir en Blob, eso se hace a mano en producción)', async () => {
  // No hay BLOB_READ_WRITE_TOKEN en las pruebas, así que put() debe fallar con 500, no con 400/401 —
  // confirma que la validación de credenciales y del menú ya pasaron correctamente.
  const r = await call(save, 'POST', Object.assign({ products: products() }, CREDS));
  assert.strictEqual(r.code, 500);
});

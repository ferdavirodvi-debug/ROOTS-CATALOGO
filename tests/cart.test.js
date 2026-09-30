const test = require('node:test');
const assert = require('node:assert');
const C = require('../js/cart.js');

const P = [
  { code: 2, name: 'Achiote molido', presentation: '1 lb', price: 75, soldOut: false, category: 'condimentos' },
  { code: 12, name: 'Consomé de pollo', presentation: '1 lb', price: 30, soldOut: false, category: 'condimentos' },
  { code: 54, name: 'Repollo con remolacha', presentation: '25.4 oz', price: 118.25, soldOut: false, category: 'conservas' },
  { code: 99, name: 'Agotado', presentation: '1 lb', price: 10, soldOut: true, category: 'condimentos' },
];

// Cotización de ejemplo tal como Root's la pidió (pedido real, precios con ISV incluido).
const COTIZACION = [
  { code: 44, name: 'Consomé de pollo', presentation: '25 lb', price: 500, category: 'sacos' },
  { code: 47, name: 'Pimienta y comino', presentation: '25 lb', price: 1700, category: 'sacos' },
  { code: 43, name: 'Achiote molido', presentation: '25 lb', price: 1500, category: 'sacos' },
  { code: 15, name: 'Empanizador regular', presentation: '454 g', price: 52, category: 'condimentos' },
  { code: 26, name: 'Sazonador completo', presentation: '454 g', price: 65, category: 'condimentos' },
  { code: 42, name: 'Vinagre condimentado', presentation: '1 galón', price: 68, category: 'salsas' },
  { code: 13, name: 'Cúrcuma', presentation: '400 g', price: 80, category: 'condimentos' },
  { code: 3, name: 'Ajo en polvo', presentation: '454 g', price: 81, category: 'condimentos' },
  { code: 4, name: 'Ajo granulado', presentation: '400 g', price: 98, category: 'condimentos' },
  { code: 20, name: 'Paprika', presentation: '400 g', price: 155, category: 'condimentos' },
];

test('money formatea con miles y 2 decimales', () => {
  assert.strictEqual(C.money(150), 'L 150.00');
  assert.strictEqual(C.money(1350), 'L 1,350.00');
  assert.strictEqual(C.money(118.25), 'L 118.25');
});

test('lineTotal evita errores de coma flotante', () => {
  assert.strictEqual(C.lineTotal(118.25, 3), 354.75);
  assert.strictEqual(C.lineTotal(0.1, 3), 0.3);
});

test('clampQty acota 1..999 y sanea', () => {
  assert.strictEqual(C.clampQty(0), 1);
  assert.strictEqual(C.clampQty(-5), 1);
  assert.strictEqual(C.clampQty(1000), 999);
  assert.strictEqual(C.clampQty('7'), 7);
  assert.strictEqual(C.clampQty('abc'), 1);
  assert.strictEqual(C.clampQty(2.9), 2);
});

test('sanitizeCart descarta desconocidos y agotados y acota cantidades', () => {
  const out = C.sanitizeCart({ 2: 3, 12: 5000, 99: 1, 777: 2, 54: 'x' }, P);
  assert.deepStrictEqual(out, { 2: 3, 12: 999, 54: 1 });
});

test('sanitizeCart tolera entradas inválidas', () => {
  assert.deepStrictEqual(C.sanitizeCart(null, P), {});
  assert.deepStrictEqual(C.sanitizeCart('x', P), {});
});

test('cartLines ordena por código y calcula totales; cartTotal suma', () => {
  const lines = C.cartLines({ 54: 3, 2: 2 }, P);
  assert.deepStrictEqual(lines.map(l => [l.product.code, l.qty, l.total]), [[2, 2, 150], [54, 3, 354.75]]);
  assert.strictEqual(C.cartTotal(lines), 504.75);
  assert.strictEqual(C.cartCount({ 54: 3, 2: 2 }), 5);
});

test('buildMessage reproduce la cotización real pedida por Root\'s (sacos + individual + RTN)', () => {
  const cart = { 44: 1, 47: 1, 43: 1, 15: 10, 26: 1, 42: 1, 13: 5, 3: 5, 4: 5, 20: 1 };
  const lines = C.cartLines(cart, COTIZACION);
  assert.strictEqual(C.cartTotal(lines), 5803);
  const msg = C.buildMessage(lines, C.cartTotal(lines), 'Burger King S de RL', '90282005167857');
  assert.strictEqual(msg, [
    'PROPUESTA DE COTIZACIÓN',
    '',
    'Achiote molido 25 lb (1 saco)',
    'L 1,500.00',
    '',
    'Consomé de pollo 25 lb (1 saco)',
    'L 500.00',
    '',
    'Pimienta y comino 25 lb (1 saco)',
    'L 1,700.00',
    '',
    'PRESENTACIÓN INDIVIDUAL',
    '',
    'Ajo en polvo 454 g (5 und)',
    'L 405.00',
    '',
    'Ajo granulado 400 g (5 und)',
    'L 490.00',
    '',
    'Cúrcuma 400 g (5 und)',
    'L 400.00',
    '',
    'Empanizador regular 454 g (10 und)',
    'L 520.00',
    '',
    'Paprika 400 g (1 und)',
    'L 155.00',
    '',
    'Sazonador completo 454 g (1 und)',
    'L 65.00',
    '',
    'Vinagre condimentado 1 galón (1 und)',
    'L 68.00',
    '',
    'TOTAL: L 5,803.00',
    '',
    'Nombre: Burger King S de RL',
    'Rtn: 90282005167857',
  ].join('\n'));
});

test('buildMessage sin RTN omite esa línea', () => {
  const lines = C.cartLines({ 2: 2, 12: 1 }, P);
  const msg = C.buildMessage(lines, C.cartTotal(lines), 'Restaurante Luna');
  assert.strictEqual(msg, [
    'PROPUESTA DE COTIZACIÓN',
    '',
    'PRESENTACIÓN INDIVIDUAL',
    '',
    'Achiote molido 1 lb (2 und)',
    'L 150.00',
    '',
    'Consomé de pollo 1 lb (1 und)',
    'L 30.00',
    '',
    'TOTAL: L 180.00',
    '',
    'Nombre: Restaurante Luna',
  ].join('\n'));
});

test('buildMessage: RTN en blanco se trata como ausente', () => {
  const lines = C.cartLines({ 2: 1 }, P);
  const msg = C.buildMessage(lines, C.cartTotal(lines), 'Restaurante Luna', '   ');
  assert.ok(!msg.includes('Rtn:'));
});

test('buildMessage: solo sacos no muestra el encabezado "PRESENTACIÓN INDIVIDUAL"', () => {
  const soloSacos = C.cartLines({ 43: 1 }, COTIZACION);
  const msg = C.buildMessage(soloSacos, C.cartTotal(soloSacos), 'Cliente');
  assert.strictEqual(msg, [
    'PROPUESTA DE COTIZACIÓN',
    '',
    'Achiote molido 25 lb (1 saco)',
    'L 1,500.00',
    '',
    'TOTAL: L 1,500.00',
    '',
    'Nombre: Cliente',
  ].join('\n'));
});

test('buildMessage: "sacos" en plural cuando la cantidad es mayor a 1', () => {
  const lines = C.cartLines({ 43: 2 }, COTIZACION);
  const msg = C.buildMessage(lines, C.cartTotal(lines), 'Cliente');
  assert.ok(msg.includes('Achiote molido 25 lb (2 sacos)'));
});

test('whatsappUrl codifica el mensaje', () => {
  const url = C.whatsappUrl('50431910999', 'Hola & adiós\nL 1');
  assert.strictEqual(url, 'https://wa.me/50431910999?text=Hola%20%26%20adi%C3%B3s%0AL%201');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { loadGasScript } from './helpers/gas-mock.mjs';

const TOKEN = 'test-token';
const SALES_HEADERS = ['id', 'timestamp', 'items', 'total', 'status', 'saleId'];

function gas({ salesHeaders = SALES_HEADERS, properties = { API_TOKEN: TOKEN } } = {}) {
  return loadGasScript({
    properties,
    sheets: {
      menu: [['id', 'name', 'price', 'isActive'], ['m1', 'Latte', 60, 'TRUE']],
      sales: [salesHeaders],
      secrets: [['value'], ['do not read']],
    },
  });
}

const sale = saleId => ({
  timestamp: '2026-12-22T00:15:00.000Z', items: 'Latte', total: 60, status: 'completed', saleId,
});

test('reads and writes are refused without the right token', () => {
  const api = gas();
  assert.equal(api.get({ action: 'get', sheet: 'menu' }).error, 'Unauthorized');
  assert.equal(api.get({ action: 'get', sheet: 'menu', token: 'wrong' }).error, 'Unauthorized');
  assert.equal(api.post({ action: 'add', sheet: 'sales', payload: sale('a') }).error, 'Unauthorized');
  assert.equal(api.post({ action: 'add', sheet: 'sales', payload: sale('a'), token: 'wrong' }).error, 'Unauthorized');
  assert.equal(api.sheets.sales.data.length, 1);
});

test('everything is refused while API_TOKEN is not set', () => {
  const api = gas({ properties: {} });
  assert.match(api.get({ action: 'get', sheet: 'menu', token: '' }).error, /API_TOKEN/);
  assert.match(api.post({ action: 'add', sheet: 'sales', payload: sale('a'), token: 'anything' }).error, /API_TOKEN/);
});

test('only the menu and sales sheets can be reached', () => {
  const api = gas();
  assert.ok(api.get({ action: 'get', sheet: 'secrets', token: TOKEN }).error);
  assert.ok(api.post({ action: 'add', sheet: 'secrets', payload: { value: 'x' }, token: TOKEN }).error);
  assert.equal(api.sheets.secrets.data.length, 2);
  assert.equal(api.get({ action: 'get', sheet: 'menu', token: TOKEN }).menu[0].name, 'Latte');
});

test('a cup sent twice with the same saleId is written once', () => {
  const api = gas();
  assert.deepEqual(api.post({ action: 'add', sheet: 'sales', payload: sale('cup-1'), token: TOKEN }), { success: true });
  assert.deepEqual(api.post({ action: 'add', sheet: 'sales', payload: sale('cup-1'), token: TOKEN }), { success: true, duplicate: true });
  api.post({ action: 'add', sheet: 'sales', payload: sale('cup-2'), token: TOKEN });

  const rows = api.sheets.sales.data.slice(1);
  assert.deepEqual(rows.map(row => row[5]), ['cup-1', 'cup-2']);
  assert.deepEqual(rows[0], ['', '2026-12-22T00:15:00.000Z', 'Latte', 60, 'completed', 'cup-1']);
  assert.equal(api.lock.held, 0, 'lock released after every add');
});

test('without a saleId column, adds still work (no duplicate check)', () => {
  const api = gas({ salesHeaders: ['id', 'timestamp', 'items', 'total', 'status'] });
  api.post({ action: 'add', sheet: 'sales', payload: sale('cup-1'), token: TOKEN });
  api.post({ action: 'add', sheet: 'sales', payload: sale('cup-1'), token: TOKEN });
  assert.equal(api.sheets.sales.data.length, 3);
});

test('update and delete still find rows by id', () => {
  const api = gas();
  assert.deepEqual(api.post({ action: 'update', sheet: 'menu', id: 'm1', payload: { price: 65 }, token: TOKEN }), { success: true });
  assert.equal(api.sheets.menu.data[1][2], 65);
  assert.equal(api.post({ action: 'delete', sheet: 'menu', id: 'm1', token: TOKEN }).success, true);
  assert.equal(api.sheets.menu.data.length, 1);
});

// The live sales sheet has no id column: rows written by the app carry a saleId,
// older rows only have their row number.
const LIVE_SALES = [
  ['timestamp', 'items', 'total', 'status', 'saleId'],
  ['2026-05-16T15:00:00.000Z', 'Latte', 40, 'completed', ''],
  ['2026-05-16T15:00:00.000Z', 'Mocha', 45, 'completed', ''],
  ['2026-12-22T00:15:00.000Z', 'Latte', 60, 'completed', 'cup-1'],
];

function liveGas() {
  return loadGasScript({ properties: { API_TOKEN: TOKEN }, sheets: { sales: LIVE_SALES } });
}

const voidSale = where => ({ action: 'update', sheet: 'sales', where, payload: { status: 'voided' }, token: TOKEN });
const statuses = api => api.sheets.sales.data.slice(1).map(row => row[3]);

test('a sale is voided by its saleId', () => {
  const api = liveGas();
  assert.deepEqual(api.post(voidSale({ saleId: 'cup-1' })), { success: true });
  assert.deepEqual(statuses(api), ['completed', 'completed', 'voided']);
  assert.match(api.post(voidSale({ saleId: 'nope' })).error, /saleId/);
});

test('an older sale without a saleId is voided by row number when time and item still match', () => {
  const api = liveGas();
  const mocha = api.get({ action: 'get', sheet: 'sales', token: TOKEN }).sales[1];
  assert.deepEqual(
    api.post(voidSale({ row: mocha._rowNumber, timestamp: mocha.timestamp, items: mocha.items })),
    { success: true },
  );
  assert.deepEqual(statuses(api), ['completed', 'voided', 'completed']);
});

test('a row that moved is not voided by mistake', () => {
  const api = liveGas();
  // The app saw the Mocha at row 3, but the sheet now has the Latte there.
  api.sheets.sales.data.splice(1, 1);
  assert.match(api.post(voidSale({ row: 3, timestamp: '2026-05-16T15:00:00.000Z', items: 'Mocha' })).error, /รีเฟรช/);
  assert.match(api.post(voidSale({ row: 99, timestamp: 'x', items: 'y' })).error, /รีเฟรช/);
  assert.match(api.post(voidSale({ row: 1, timestamp: 'timestamp', items: 'items' })).error, /รีเฟรช/, 'header row is never a target');
  assert.deepEqual(statuses(api), ['completed', 'completed']);
});

test('a timestamp stored as a date cell matches the ISO text the app received', () => {
  const api = loadGasScript({
    properties: { API_TOKEN: TOKEN },
    sheets: { sales: [LIVE_SALES[0], [new Date('2026-05-16T15:00:00.000Z'), 'Latte', 40, 'completed', '']] },
  });
  const [latte] = api.get({ action: 'get', sheet: 'sales', token: TOKEN }).sales;
  assert.equal(latte.timestamp, '2026-05-16T15:00:00.000Z');
  assert.deepEqual(api.post(voidSale({ row: 2, timestamp: latte.timestamp, items: 'Latte' })), { success: true });
});

test('a malformed body is answered with an error, not an exception', () => {
  assert.equal(gas().postRaw('not json').error, 'Invalid JSON body');
});

 test('batch retries do not duplicate sales', () => {
  const api = gas();
  const rows = [sale('a'.repeat(32)), sale('b'.repeat(32))];
  const request = {action:'addBatch', sheet:'sales', payload:{rows}, token:TOKEN};
  assert.equal(api.post(request).success,true);
  assert.equal(api.post(request).success,true);
  assert.equal(api.sheets.sales.data.length,3);
  assert.equal(api.lock.held,0);
});
test('batch refuses missing saleId column', () => {
  const api = gas({salesHeaders: SALES_HEADERS.slice(0,-1)});
  assert.match(api.post({action:'addBatch',sheet:'sales',payload:{rows:[sale('a'.repeat(32))]},token:TOKEN}).error,/saleId/);
  assert.equal(api.sheets.sales.data.length,1);
});
test('today scope preserves original row numbers', () => {
  const api = gas();
  api.post({action:'add',sheet:'sales',payload:{...sale('old'),timestamp:'2000-01-01T00:00:00Z'},token:TOKEN});
  api.post({action:'add',sheet:'sales',payload:{...sale('new'),timestamp:new Date().toISOString()},token:TOKEN});
  const rows = api.get({sheet:'sales',scope:'today',token:TOKEN}).sales;
  assert.equal(rows.length,1);
  assert.equal(rows[0]._rowNumber,3);
});

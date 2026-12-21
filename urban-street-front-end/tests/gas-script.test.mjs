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

test('a malformed body is answered with an error, not an exception', () => {
  assert.equal(gas().postRaw('not json').error, 'Invalid JSON body');
});

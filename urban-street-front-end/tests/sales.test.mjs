import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeSales, readSaleRowMatch, saleRowMatch } from '../lib/sales.ts';

// Rows as GAS returns them for the live sales sheet (no id column).
const ROWS = [
  { timestamp: '2026-05-16T15:00:00.000Z', items: 'Latte', total: 40, status: 'completed', saleId: '', _rowNumber: 2 },
  { timestamp: '2026-05-16T15:00:00.000Z', items: 'Mocha', total: 45, status: 'voided', saleId: '', _rowNumber: 3 },
  { timestamp: '2026-12-22T00:15:00.000Z', items: 'Latte', total: 60, status: 'completed', saleId: 'cup-1', _rowNumber: 4 },
];

test('every sale gets a unique id: its saleId, or its row for older rows', () => {
  const sales = normalizeSales(ROWS);
  assert.deepEqual(sales.map(sale => sale.id), ['cup-1', 'row-3', 'row-2']);
  assert.equal(new Set(sales.map(sale => sale.id)).size, sales.length);
});

test('sales are listed newest first, later rows first within one order', () => {
  const sales = normalizeSales([...ROWS].reverse());
  assert.deepEqual(sales.map(sale => sale.rowNumber), [4, 3, 2]);
});

test('fields are normalised', () => {
  const [newest, mocha] = normalizeSales(ROWS);
  assert.deepEqual(newest, {
    id: 'cup-1', timestamp: '2026-12-22T00:15:00.000Z', items: 'Latte', total: 60,
    status: 'completed', saleId: 'cup-1', rowNumber: 4,
  });
  assert.equal(mocha.status, 'voided');
  assert.equal(mocha.saleId, undefined);
});

test('void targets the saleId when there is one, otherwise the row checked by time and item', () => {
  const [newest, mocha] = normalizeSales(ROWS);
  assert.deepEqual(saleRowMatch(newest), { saleId: 'cup-1' });
  assert.deepEqual(saleRowMatch(mocha), { row: 3, timestamp: '2026-05-16T15:00:00.000Z', items: 'Mocha' });
  assert.equal(saleRowMatch({ ...mocha, rowNumber: undefined }), null);
});

test('the proxy only forwards a well-formed where', () => {
  assert.equal(readSaleRowMatch(undefined), undefined);
  assert.deepEqual(readSaleRowMatch({ saleId: 'cup-1' }), { saleId: 'cup-1' });
  assert.deepEqual(
    readSaleRowMatch({ row: 3, timestamp: 't', items: 'Mocha' }),
    { row: 3, timestamp: 't', items: 'Mocha' },
  );
  for (const bad of [
    null, 'cup-1', [], {}, { saleId: '' }, { saleId: 5 }, { saleId: 'x'.repeat(101) },
    { saleId: 'cup-1', row: 3 }, { row: 1, timestamp: 't', items: 'i' }, { row: 2.5, timestamp: 't', items: 'i' },
    { row: '3', timestamp: 't', items: 'i' }, { row: 3, timestamp: 't' }, { row: 3, timestamp: 't', items: 'i', extra: 1 },
  ]) {
    assert.equal(readSaleRowMatch(bad), null, JSON.stringify(bad));
  }
});

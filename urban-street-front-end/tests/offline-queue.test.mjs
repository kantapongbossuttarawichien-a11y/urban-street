import assert from 'node:assert/strict';
import test from 'node:test';
import {
  OFFLINE_QUEUE_KEY,
  createOfflineOrder,
  drainQueue,
  enqueueOrder,
  isOrderSent,
  loadQueue,
} from '../lib/offlineQueue.ts';

function memoryStorage(initial) {
  const map = new Map(initial === undefined ? [] : [[OFFLINE_QUEUE_KEY, JSON.stringify(initial)]]);
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
}

/** A backend that records cups and fails the calls listed in failOn (1-based). */
function backend(failOn = []) {
  const saved = [];
  let calls = 0;
  const send = async (line, timestamp) => {
    calls++;
    await new Promise(resolve => setTimeout(resolve, 1));
    if (failOn.includes(calls)) throw new Error('network down');
    saved.push({ saleId: line.saleId, name: line.name, timestamp });
  };
  return { send, saved, calls: () => calls };
}

let idCounter = 0;
const ids = () => `sale-${++idCounter}`;
const cups = names => names.map(name => ({ name, price: 50 }));

test('a queued order is sent with the time it was sold, not the time it was synced', async () => {
  const storage = memoryStorage();
  const soldAt = new Date('2026-12-22T00:05:00.000Z');
  enqueueOrder(storage, createOfflineOrder(cups(['Latte']), soldAt, ids));

  const offline = backend([1]);
  assert.deepEqual(await drainQueue(storage, offline.send), { sent: 0, pendingOrders: 1 });

  const online = backend();
  await drainQueue(storage, online.send);
  assert.equal(online.saved[0].timestamp, soldAt.toISOString());
  assert.deepEqual(loadQueue(storage), []);
});

test('a failure part-way through an order re-sends only the cups not yet saved', async () => {
  const storage = memoryStorage();
  const order = createOfflineOrder(cups(['Latte', 'Mocha', 'Americano']), new Date('2026-12-22T00:10:00.000Z'), ids);
  enqueueOrder(storage, order);

  const flaky = backend([2]);
  const first = await drainQueue(storage, flaky.send);
  assert.deepEqual(first, { sent: 1, pendingOrders: 1 });
  assert.deepEqual(loadQueue(storage)[0].lines.map(line => line.name), ['Mocha', 'Americano']);
  assert.equal(isOrderSent(storage, order), false);

  const retry = backend();
  await drainQueue(storage, retry.send);
  const all = [...flaky.saved, ...retry.saved];
  assert.deepEqual(all.map(cup => cup.name), ['Latte', 'Mocha', 'Americano']);
  assert.equal(new Set(all.map(cup => cup.saleId)).size, 3, 'no cup saved twice');
  assert.ok(all.every(cup => cup.timestamp === order.timestamp), 'cups keep their order time');
  assert.equal(isOrderSent(storage, order), true);
});

test('drains started together never send the same cup twice', async () => {
  const storage = memoryStorage();
  enqueueOrder(storage, createOfflineOrder(cups(['Latte', 'Mocha']), new Date(), ids));
  enqueueOrder(storage, createOfflineOrder(cups(['Matcha']), new Date(), ids));

  const api = backend();
  await Promise.all([drainQueue(storage, api.send), drainQueue(storage, api.send), drainQueue(storage, api.send)]);
  assert.deepEqual(api.saved.map(cup => cup.name), ['Latte', 'Mocha', 'Matcha']);
  assert.equal(api.calls(), 3);
});

test('an order queued while a drain is running is kept and sent by the next drain', async () => {
  const storage = memoryStorage();
  enqueueOrder(storage, createOfflineOrder(cups(['Latte']), new Date(), ids));

  const api = backend();
  const running = drainQueue(storage, api.send);
  const late = createOfflineOrder(cups(['Mocha']), new Date(), ids);
  enqueueOrder(storage, late);
  await running;
  await drainQueue(storage, api.send);

  assert.deepEqual(api.saved.map(cup => cup.name), ['Latte', 'Mocha']);
  assert.equal(isOrderSent(storage, late), true);
});

test('the drain stops at the first failure and keeps later orders queued', async () => {
  const storage = memoryStorage();
  enqueueOrder(storage, createOfflineOrder(cups(['Latte']), new Date(), ids));
  enqueueOrder(storage, createOfflineOrder(cups(['Mocha']), new Date(), ids));

  const down = backend([1]);
  assert.deepEqual(await drainQueue(storage, down.send), { sent: 0, pendingOrders: 2 });
  assert.equal(down.calls(), 1);
});

test('orders saved by the previous version are upgraded once with stable saleIds', () => {
  const storage = memoryStorage([
    { items: [{ id: 'm1', name: 'Latte', price: 60, isActive: true, orderIndex: 1 }], total: 60 },
    { items: [], total: 0 },
    'garbage',
  ]);
  const now = new Date('2026-12-22T01:00:00.000Z');
  const first = loadQueue(storage, now);
  assert.equal(first.length, 1);
  assert.equal(first[0].timestamp, now.toISOString());
  assert.deepEqual(first[0].lines.map(line => [line.name, line.price]), [['Latte', 60]]);
  assert.deepEqual(loadQueue(storage), first, 'second read returns the same saleIds');
});

test('a corrupt queue is treated as empty', () => {
  const storage = { getItem: () => '{not json', setItem: () => {} };
  assert.deepEqual(loadQueue(storage), []);
});

test('new sale ids are unique 32-character hex strings', () => {
  const order = createOfflineOrder(cups(['Latte', 'Latte']));
  const [a, b] = order.lines.map(line => line.saleId);
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.notEqual(a, b);
});

test('batch failure retains unacknowledged cups and retry clears them', async () => {
  const storage = memoryStorage();
  const order = createOfflineOrder(cups(Array(51).fill('Tea')), new Date(), ids);
  enqueueOrder(storage,order);
  const sent = [];
  const single = async () => { throw new Error('unexpected single'); };
  const first = await drainQueue(storage,single,async lines => { if(lines.length===1) throw new Error('offline'); sent.push(...lines); });
  assert.deepEqual(first,{sent:50,pendingOrders:1});
  assert.equal(loadQueue(storage)[0].lines.length,1);
  await drainQueue(storage,single,async lines => { sent.push(...lines); });
  assert.equal(new Set(sent.map(x=>x.saleId)).size,51);
  assert.equal(loadQueue(storage).length,0);
});

test('storage read failure is not mistaken for an empty queue', () => {
  const storage = {getItem: () => {throw new Error('storage unavailable');},setItem: () => {throw new Error('unexpected write');}};
  assert.throws(() => enqueueOrder(storage, createOfflineOrder(cups(['Tea']))), /storage unavailable/);
});

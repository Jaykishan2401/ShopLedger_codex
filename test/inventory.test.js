'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return {
    id: 1,
    sku: 'SKU-1',
    name: 'Sample Product',
    hsn: '1006',
    price: 10,
    stock,
    reserved
  };
}

function lineItem(qty) {
  // Match the line-item shape constructed by routes/orders.js.
  return {
    id: 1,
    sku: 'SKU-1',
    name: 'Sample Product',
    hsn: '1006',
    price: 10,
    qty
  };
}

test('CURRENT BEHAVIOUR: inventory check allows buying exactly one sellable unit', function () {
  const item = product(1, 0);
  assert.deepEqual(inventory.check([item], [lineItem(1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory check rejects quantity above sellable stock', function () {
  const item = product(1, 0);
  assert.deepEqual(inventory.check([item], [lineItem(2)]), {
    ok: false,
    msg: 'Sample Product is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: inventory check accepts a zero quantity', function () {
  const item = product(1, 0);
  assert.deepEqual(inventory.check([item], [lineItem(0)]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory check allows all remaining stock after reservations', function () {
  const item = product(4, 3);
  assert.equal(inventory.getSellableStock(item), 1);
  assert.deepEqual(inventory.check([item], [lineItem(1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock once and leaves reserved stock unchanged', function () {
  const item = product(10, 4);
  const items = [lineItem(2)];
  const db = {
    products: [item],
    orders: [{
      id: 2001,
      status: 'pending',
      paymentMode: 'cash',
      customerId: null,
      total: 20,
      items
    }]
  };

  const before = { stock: item.stock, reserved: item.reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: item.stock, reserved: item.reserved };
  const cancelled = orders.cancel(db, 2001, 'test cancellation');
  const afterCancel = { stock: item.stock, reserved: item.reserved };
  const cancelledAgain = orders.cancel(db, 2001, 'repeat cancellation');

  assert.deepEqual(before, { stock: 10, reserved: 4 });
  assert.deepEqual(afterReserve, { stock: 8, reserved: 4 });
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 10, reserved: 4 });
  assert.deepEqual(cancelledAgain, { ok: false, error: 'Order #2001 is already cancelled' });
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, afterCancel);
});

test('FIX: inventory check allows exactly the remaining sellable quantity but rejects more', function () {
  assert.deepEqual(inventory.check([product(1, 0)], [lineItem(1)]), { ok: true });
  assert.deepEqual(inventory.check([product(4, 3)], [lineItem(1)]), { ok: true });
  assert.deepEqual(inventory.check([product(1, 0)], [lineItem(2)]), {
    ok: false,
    msg: 'Sample Product is out of stock (1 sellable available)'
  });
  assert.deepEqual(inventory.check([product(1, 0)], [lineItem(1), lineItem(1)]), {
    ok: false,
    msg: 'Sample Product is out of stock (1 sellable available)'
  });
});

test('FIX: cancelling a pending order restores stock once and preserves reserved units', function () {
  const item = product(10, 4);
  const items = [lineItem(2)];
  const db = {
    products: [item],
    orders: [{
      id: 2001,
      status: 'pending',
      paymentMode: 'cash',
      customerId: null,
      total: 20,
      items
    }]
  };

  inventory.reserve(db.products, items);
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, { stock: 8, reserved: 4 });
  const cancelled = orders.cancel(db, 2001, 'test cancellation');
  assert.equal(cancelled.ok, true);
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, { stock: 10, reserved: 4 });
  const cancelledAgain = orders.cancel(db, 2001, 'repeat cancellation');
  assert.equal(cancelledAgain.ok, false);
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, { stock: 10, reserved: 4 });
});

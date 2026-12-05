'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function customerDb() {
  return {
    nextSettlementId: 501,
    settlements: [],
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }]
  };
}

test('CURRENT BEHAVIOUR: order list sorts DD/MM/YYYY dates newest first', function () {
  const listed = orders.list(orderDb());
  assert.deepEqual(listed.map(function (order) { return order.id; }), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: YYYY-MM-DD from filter compares DD/MM/YYYY orders chronologically', function () {
  const listed = orders.list(orderDb(), { from: '2022-02-01' });
  assert.deepEqual(listed.map(function (order) { return order.id; }), [1]);
});

test('CURRENT BEHAVIOUR: YYYY-MM-DD to filter includes earlier DD/MM/YYYY orders', function () {
  const listed = orders.list(orderDb(), { to: '2022-02-01' });
  assert.deepEqual(listed.map(function (order) { return order.id; }), [2, 3]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns a sortable ISO date key', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
});

test('CURRENT BEHAVIOUR: fiscal year handles DD/MM/YYYY and date-picker input', function () {
  assert.equal(dates.getFiscalYear('15/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-15'), 'FY22-23');
});

test('CURRENT BEHAVIOUR: numeric settlement subtracts from Meera balance', function () {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'upi', 'counter payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement amount is converted before updating totals', function () {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON amount');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement is rejected without changing the customer', function () {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 0, 'cash', 'zero');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: negative settlement is rejected without changing the customer', function () {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, -25, 'cash', 'negative');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected without changing the customer', function () {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 'not-a-number', 'cash', 'invalid');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('FIX: order history sorts chronologically and filters an inclusive date range', function () {
  const db = orderDb();
  assert.deepEqual(orders.list(db).map(function (order) { return order.id; }), [1, 2, 3]);
  assert.deepEqual(orders.list(db, {
    from: '2022-01-01',
    to: '2022-02-01'
  }).map(function (order) { return order.id; }), [2]);
});

test('FIX: string settlement amount updates Meera balance as a number', function () {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON amount');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIX: zero, negative, and non-numeric settlement amounts are rejected', function () {
  [0, -25, 'not-a-number'].forEach(function (amount) {
    const db = customerDb();
    const result = ledger.recordSettlement(db, 1, amount, 'cash', 'invalid');

    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  });
});

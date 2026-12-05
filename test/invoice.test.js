'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function makeOrder(id, items, coupon) {
  return { id, items, coupon };
}

function item(name, sku, hsn, price, qty, gstRate) {
  return { name, sku, hsn, price, qty, gstRate };
}

test('CURRENT BEHAVIOUR: #1001-like mixed 5% and 12% order without coupon', function () {
  const order = makeOrder(1001, [
    item('Toor Dal', 'GRN-002', '0713', 165, 2, 5),
    item('Ghee', 'DRY-001', '0405', 280, 1, 12)
  ], '');
  const figures = invoice.computeInvoiceFigures(order);
  const checkout = pricing.computeTotals(order.items, order.coupon);

  assert.equal(checkout.total, 660.1);
  assert.deepEqual(figures, {
    subtotal: 610,
    discount: 0,
    tax: 50.1,
    cgst: 25.05,
    sgst: 25.05,
    total: 660.1,
    rows: [
      { name: 'Toor Dal', sku: 'GRN-002', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, discount: 0, taxable: 330, lineTax: 16.5, net: 346.5 },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', qty: 1, price: 280, gstPercent: 12, line: 280, discount: 0, taxable: 280, lineTax: 33.6, net: 313.6 }
    ]
  });
});

test('CURRENT BEHAVIOUR: #1002-like SAVE10 order', function () {
  const order = makeOrder(1002, [
    item('Rice', 'GRN-001', '1006', 640, 1, 5),
    item('Sunflower Oil', 'OIL-001', '1512', 190, 2, 5)
  ], 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);
  const checkout = pricing.computeTotals(order.items, order.coupon);

  assert.equal(checkout.total, 963.9);
  assert.deepEqual(figures, {
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9,
    rows: [
      { name: 'Rice', sku: 'GRN-001', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, discount: 64, taxable: 576, lineTax: 28.8, net: 604.8 },
      { name: 'Sunflower Oil', sku: 'OIL-001', hsn: '1512', qty: 2, price: 190, gstPercent: 5, line: 380, discount: 38, taxable: 342, lineTax: 17.1, net: 359.1 }
    ]
  });
});

test('CURRENT BEHAVIOUR: #1004-like SAVE10 order respects the configured cap', function () {
  const order = makeOrder(1004, [
    item('Groundnut Oil', 'OIL-002', '1508', 1120, 2)
  ], 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);
  const checkout = pricing.computeTotals(order.items, order.coupon);

  assert.equal(checkout.discount, 150);
  assert.equal(checkout.tax, 104.5);
  assert.equal(checkout.total, 2194.5);
  assert.deepEqual(figures, {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [
      { name: 'Groundnut Oil', sku: 'OIL-002', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, discount: 150, taxable: 2090, lineTax: 104.5, net: 2194.5 }
    ]
  });
});

test('CURRENT BEHAVIOUR: #1008-like all-18% order without coupon', function () {
  const order = makeOrder(1008, [
    item('Tea', 'BEV-001', '0902', 140, 1, 18),
    item('Sherbet', 'BEV-003', '2106', 180, 2, 18)
  ], '');
  const figures = invoice.computeInvoiceFigures(order);
  const checkout = pricing.computeTotals(order.items, order.coupon);

  assert.equal(checkout.total, 590);
  assert.deepEqual(figures, {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590,
    rows: [
      { name: 'Tea', sku: 'BEV-001', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, discount: 0, taxable: 140, lineTax: 25.2, net: 165.2 },
      { name: 'Sherbet', sku: 'BEV-003', hsn: '2106', qty: 2, price: 180, gstPercent: 18, line: 360, discount: 0, taxable: 360, lineTax: 64.8, net: 424.8 }
    ]
  });
});

test('FIX: invoice figures match checkout for capped SAVE10 after-discount GST', function () {
  const order = makeOrder(1004, [
    item('Groundnut Oil', 'OIL-002', '1508', 1120, 2)
  ], 'SAVE10');
  const figures = invoice.computeInvoiceFigures(order);
  const checkout = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual({
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    rows: figures.rows
  }, {
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total,
    rows: [{
      name: 'Groundnut Oil',
      sku: 'OIL-002',
      hsn: '1508',
      qty: 2,
      price: 1120,
      gstPercent: 5,
      line: 2240,
      discount: 150,
      taxable: 2090,
      lineTax: 104.5,
      net: 2194.5
    }]
  });
});

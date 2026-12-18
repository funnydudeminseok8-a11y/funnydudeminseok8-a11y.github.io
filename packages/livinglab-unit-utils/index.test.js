import test from 'node:test';
import assert from 'node:assert/strict';
import { convert, formatBytes, categories, units } from './index.js';

const close = (actual, expected, tolerance = 1e-9) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `${actual} is not within ${tolerance} of ${expected}`
  );
};

test('length conversions are exact against SI definitions', () => {
  close(convert(5, 'km', 'mi'), 3.1068559611866697);
  close(convert(1, 'mi', 'km'), 1.609344);
  close(convert(12, 'in', 'cm'), 30.48);
  close(convert(1, 'ft', 'in'), 12);
  close(convert(1, 'nmi', 'm'), 1852);
});

test('mass conversions use the international avoirdupois definitions', () => {
  close(convert(1, 'lb', 'g'), 453.59237);
  close(convert(16, 'oz', 'lb'), 1);
  close(convert(1, 'st', 'lb'), 14);
  close(convert(1000, 'kg', 't'), 1, 1e-12);
});

test('area and volume conversions', () => {
  close(convert(1, 'acre', 'm2'), 4046.8564224);
  close(convert(1, 'ha', 'acre'), 2.4710538146716534);
  close(convert(1, 'gal', 'l'), 3.785411784);
  close(convert(2, 'cup', 'ml'), 473.176473);
  close(convert(1, 'gal_uk', 'l'), 4.54609);
});

test('speed conversions', () => {
  close(convert(100, 'kmh', 'mph'), 62.13711922373339);
  close(convert(1, 'kn', 'kmh'), 1.852, 1e-9);
  close(convert(60, 'fps', 'mph'), 40.90909090909091);
});

test('data conversions cover decimal and binary prefixes', () => {
  close(convert(1, 'KiB', 'B'), 1024, 1e-12);
  close(convert(1, 'MB', 'KiB'), 976.5625, 1e-12);
  close(convert(8, 'bit', 'B'), 1, 1e-12);
  close(convert(1, 'TiB', 'GiB'), 1024, 1e-12);
});

test('time conversions', () => {
  close(convert(1, 'week', 'h'), 168);
  close(convert(90, 'min', 'h'), 1.5);
  close(convert(500, 'ms', 's'), 0.5);
});

test('temperature conversions', () => {
  close(convert(100, 'c', 'f'), 212, 1e-9);
  close(convert(32, 'f', 'c'), 0, 1e-9);
  close(convert(0, 'c', 'k'), 273.15);
  close(convert(300, 'k', 'c'), 26.850000000000023, 1e-9);
  assert.equal(convert(-40, 'c', 'f'), convert(-40, 'f', 'c'));
});

test('unit names are case-insensitive and temperature aliases work', () => {
  close(convert(1, 'KM', 'Mi'), 0.621371192237334);
  close(convert(212, 'Fahrenheit', 'celsius'), 100, 1e-9);
  close(convert(1, 'GiB', 'gib'), 1, 1e-12);
});

test('bad input is rejected with a clear error', () => {
  assert.throws(() => convert(1, 'km', 'kg'), RangeError);
  assert.throws(() => convert(1, 'parsec', 'm'), RangeError);
  assert.throws(() => convert(Number.NaN, 'm', 'km'), TypeError);
});

test('formatBytes handles decimal and binary units', () => {
  assert.equal(formatBytes(999), '999 B');
  assert.equal(formatBytes(1500), '1.5 KB');
  assert.equal(formatBytes(1500, { binary: true }), '1.46 KiB');
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(-2048), '-2.05 KB');
  assert.equal(formatBytes(1_073_741_824, { binary: true, decimals: 0 }), '1 GiB');
});

test('the catalogue lists every category and unit', () => {
  assert.deepEqual([...categories].sort(), [
    'area',
    'data',
    'length',
    'mass',
    'speed',
    'temperature',
    'time',
    'volume',
  ]);
  for (const category of categories) {
    assert.ok(units[category].length > 0, `${category} has units`);
  }
  assert.ok(units.temperature.includes('f'));
});

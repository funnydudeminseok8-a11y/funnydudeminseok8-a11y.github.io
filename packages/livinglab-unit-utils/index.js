/**
 * livinglab-unit-utils
 * Tiny zero-dependency unit converter + byte formatter.
 *
 * Part of the free Life Tools set: https://funnydudeminseok8-a11y.github.io/en/
 * MIT License.
 */

/** Linear unit factors, each relative to the category's base unit. */
const FACTORS = Object.freeze({
  length: {
    // base: metre
    mm: 0.001,
    cm: 0.01,
    m: 1,
    km: 1000,
    in: 0.0254,
    ft: 0.3048,
    yd: 0.9144,
    mi: 1609.344,
    nmi: 1852,
  },
  mass: {
    // base: kilogram
    mg: 1e-6,
    g: 0.001,
    kg: 1,
    t: 1000,
    oz: 0.028349523125,
    lb: 0.45359237,
    st: 6.35029318,
  },
  area: {
    // base: square metre
    mm2: 1e-6,
    cm2: 1e-4,
    m2: 1,
    ha: 10000,
    km2: 1e6,
    in2: 0.00064516,
    ft2: 0.09290304,
    yd2: 0.83612736,
    acre: 4046.8564224,
    mi2: 2589988.110336,
  },
  volume: {
    // base: litre
    ml: 0.001,
    l: 1,
    m3: 1000,
    tsp: 0.00492892159375,
    tbsp: 0.01478676478125,
    floz: 0.0295735295625,
    cup: 0.2365882365,
    pint: 0.473176473,
    quart: 0.946352946,
    gal: 3.785411784,
    gal_uk: 4.54609,
  },
  speed: {
    // base: metre per second
    mps: 1,
    kmh: 1 / 3.6,
    mph: 0.44704,
    kn: 0.5144444444444445,
    fps: 0.3048,
  },
  data: {
    // base: byte
    bit: 0.125,
    B: 1,
    KB: 1000,
    MB: 1e6,
    GB: 1e9,
    TB: 1e12,
    KiB: 1024,
    MiB: 1048576,
    GiB: 1073741824,
    TiB: 1099511627776,
  },
  time: {
    // base: second
    ms: 0.001,
    s: 1,
    min: 60,
    h: 3600,
    day: 86400,
    week: 604800,
  },
});

/** Temperature units handled by their own formula. */
const TEMPERATURE_UNITS = Object.freeze(['c', 'f', 'k']);

/** All category names. */
export const categories = Object.freeze(Object.keys(FACTORS).concat('temperature'));

/** Map of category -> list of unit names. */
export const units = Object.freeze(
  Object.fromEntries(
    Object.entries(FACTORS)
      .map(([category, table]) => [category, Object.freeze(Object.keys(table))])
      .concat([['temperature', TEMPERATURE_UNITS]])
  )
);

function normalise(unit) {
  if (typeof unit !== 'string' || unit.length === 0) {
    throw new TypeError('unit must be a non-empty string');
  }
  const trimmed = unit.trim();
  const lower = trimmed.toLowerCase();
  // Temperature aliases
  if (lower === 'c' || lower === 'celsius' || lower === '°c') return { category: 'temperature', unit: 'c' };
  if (lower === 'f' || lower === 'fahrenheit' || lower === '°f') return { category: 'temperature', unit: 'f' };
  if (lower === 'k' || lower === 'kelvin') return { category: 'temperature', unit: 'k' };
  for (const [category, table] of Object.entries(FACTORS)) {
    if (Object.prototype.hasOwnProperty.call(table, trimmed)) return { category, unit: trimmed };
    const match = Object.keys(table).find((key) => key.toLowerCase() === lower);
    if (match) return { category, unit: match };
  }
  return null;
}

function toCelsius(value, unit) {
  if (unit === 'c') return value;
  if (unit === 'f') return ((value - 32) * 5) / 9;
  return value - 273.15;
}

function fromCelsius(value, unit) {
  if (unit === 'c') return value;
  if (unit === 'f') return (value * 9) / 5 + 32;
  return value + 273.15;
}

/**
 * Convert a number between units.
 *
 * @param {number} value amount to convert
 * @param {string} from source unit, e.g. "km" or "fahrenheit"
 * @param {string} to target unit, e.g. "mi" or "celsius"
 * @returns {number} converted amount
 */
export function convert(value, from, to) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    throw new TypeError('value must be a finite number');
  }
  const source = normalise(from);
  const target = normalise(to);
  if (!source) throw new RangeError(`unknown unit: ${from}`);
  if (!target) throw new RangeError(`unknown unit: ${to}`);
  if (source.category !== target.category) {
    throw new RangeError(`cannot convert ${source.category} to ${target.category}`);
  }
  if (source.category === 'temperature') {
    return fromCelsius(toCelsius(amount, source.unit), target.unit);
  }
  const table = FACTORS[source.category];
  return (amount * table[source.unit]) / table[target.unit];
}

/**
 * Format a byte count as a human readable size.
 *
 * @param {number} bytes size in bytes
 * @param {{binary?: boolean, decimals?: number}} [options] binary uses 1024-based units (KiB, MiB, ...)
 * @returns {string} e.g. "1.5 KB" or "1.46 KiB"
 */
export function formatBytes(bytes, options = {}) {
  const size = Number(bytes);
  if (!Number.isFinite(size)) {
    throw new TypeError('bytes must be a finite number');
  }
  const binary = Boolean(options.binary);
  const decimals = Number.isInteger(options.decimals) ? options.decimals : 2;
  const step = binary ? 1024 : 1000;
  const labels = binary ? ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'] : ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

  const abs = Math.abs(size);
  let index = 0;
  let scaled = abs;
  while (scaled >= step && index < labels.length - 1) {
    scaled /= step;
    index += 1;
  }
  const rounded = index === 0 ? scaled : Number(scaled.toFixed(decimals));
  return `${size < 0 ? '-' : ''}${rounded} ${labels[index]}`;
}

export default { convert, formatBytes, categories, units };

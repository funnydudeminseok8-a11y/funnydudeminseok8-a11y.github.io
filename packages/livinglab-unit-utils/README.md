# livinglab-unit-utils

Tiny, zero-dependency unit converter for JavaScript and Python — plus a byte formatter.
Both packages share the same unit table and the same API, so a value converted in Node
and in Python gives the same number.

- npm: [`livinglab-unit-utils`](https://www.npmjs.com/package/livinglab-unit-utils)
- PyPI: [`livinglab-unit-utils`](https://pypi.org/project/livinglab-unit-utils/)

It is the library behind the unit and size calculators in **Life Tools**, a set of 350
free browser tools that run entirely in your browser: <https://funnydudeminseok8-a11y.github.io/en/>
(한국어: <https://funnydudeminseok8-a11y.github.io/>). No account, no upload — the same idea
applies here: no dependencies, no network calls.

## Install

```bash
npm install livinglab-unit-utils      # JavaScript / TypeScript
pip install livinglab-unit-utils      # Python 3.9+
```

## Units

| Category | Units |
| --- | --- |
| `length` | `mm` `cm` `m` `km` `in` `ft` `yd` `mi` `nmi` |
| `mass` | `mg` `g` `kg` `t` `oz` `lb` `st` |
| `area` | `mm2` `cm2` `m2` `ha` `km2` `in2` `ft2` `yd2` `acre` `mi2` |
| `volume` | `ml` `l` `m3` `tsp` `tbsp` `floz` `cup` `pint` `quart` `gal` `gal_uk` |
| `speed` | `mps` `kmh` `mph` `kn` `fps` |
| `data` | `bit` `B` `KB` `MB` `GB` `TB` `KiB` `MiB` `GiB` `TiB` |
| `time` | `ms` `s` `min` `h` `day` `week` |
| `temperature` | `c` `f` `k` (also `celsius`, `fahrenheit`, `kelvin`, `°c`, `°f`) |

Unit names are matched case-insensitively, so `KM`, `km` and `Km` are the same unit;
`MB` and `mb` are too. Factors are the exact SI and international definitions
(1 in = 25.4 mm, 1 lb = 453.59237 g, 1 gal = 3.785411784 L, 1 acre = 4046.8564224 m²)
and are unit-tested against those values.

## JavaScript

```js
import { convert, formatBytes, units, categories } from 'livinglab-unit-utils';

convert(5, 'km', 'mi');          // 3.1068559611866697
convert(100, 'c', 'f');          // 212
convert(1, 'GiB', 'MiB');        // 1024
convert(3, 'tbsp', 'ml');        // 44.36029434375

formatBytes(1500);                        // '1.5 KB'
formatBytes(1500, { binary: true });      // '1.46 KiB'
formatBytes(1_073_741_824, { decimals: 0 }); // '1 GB'

categories;  // ['length', 'mass', 'area', 'volume', 'speed', 'data', 'time', 'temperature']
units.data;  // ['bit', 'B', 'KB', 'MB', 'GB', 'TB', 'KiB', 'MiB', 'GiB', 'TiB']
```

Errors: `RangeError` for an unknown unit or a cross-category conversion, `TypeError`
for a value that is not a finite number. TypeScript types ship with the package.

## Python

```python
from livinglab_unit_utils import convert, format_bytes

convert(5, "km", "mi")        # 3.1068559611866697
convert(100, "c", "f")        # 212.0
convert(1, "GiB", "MiB")      # 1024.0

format_bytes(1500)                     # '1.5 KB'
format_bytes(1500, binary=True)        # '1.46 KiB'
format_bytes(1500, decimals=0)         # '2 KB'
```

Errors raise `UnitError` (a `ValueError` subclass) for an unknown unit or a
cross-category conversion, and `TypeError` for a value that is not a finite number.

## Why another converter?

Most converters pull in a big dependency or a chain of packages. This one is a single
file with a frozen factor table, no runtime dependencies, no I/O, and identical results
in JS and Python — small enough to read in one sitting.

## Development

```bash
# JavaScript
npm test                 # node --test

# Python
pip install -e ./python pytest
python -m pytest python/tests
```

## License

MIT © Minseok Kim (livinglab-kr)

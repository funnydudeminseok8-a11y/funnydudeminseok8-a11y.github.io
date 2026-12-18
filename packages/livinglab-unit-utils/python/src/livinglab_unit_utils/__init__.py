"""livinglab-unit-utils

Tiny zero-dependency unit converter + byte formatter.

Part of the free Life Tools set: https://funnydudeminseok8-a11y.github.io/en/
MIT License.
"""

from __future__ import annotations

from typing import Dict, Mapping, Tuple

__all__ = ["convert", "format_bytes", "categories", "units", "UnitError"]

__version__ = "0.1.0"


class UnitError(ValueError):
    """Raised when a unit is unknown or two different quantities are mixed."""


# Linear unit factors, each relative to the category's base unit.
_FACTORS: Dict[str, Dict[str, float]] = {
    "length": {  # base: metre
        "mm": 0.001,
        "cm": 0.01,
        "m": 1.0,
        "km": 1000.0,
        "in": 0.0254,
        "ft": 0.3048,
        "yd": 0.9144,
        "mi": 1609.344,
        "nmi": 1852.0,
    },
    "mass": {  # base: kilogram
        "mg": 1e-6,
        "g": 0.001,
        "kg": 1.0,
        "t": 1000.0,
        "oz": 0.028349523125,
        "lb": 0.45359237,
        "st": 6.35029318,
    },
    "area": {  # base: square metre
        "mm2": 1e-6,
        "cm2": 1e-4,
        "m2": 1.0,
        "ha": 10000.0,
        "km2": 1e6,
        "in2": 0.00064516,
        "ft2": 0.09290304,
        "yd2": 0.83612736,
        "acre": 4046.8564224,
        "mi2": 2589988.110336,
    },
    "volume": {  # base: litre
        "ml": 0.001,
        "l": 1.0,
        "m3": 1000.0,
        "tsp": 0.00492892159375,
        "tbsp": 0.01478676478125,
        "floz": 0.0295735295625,
        "cup": 0.2365882365,
        "pint": 0.473176473,
        "quart": 0.946352946,
        "gal": 3.785411784,
        "gal_uk": 4.54609,
    },
    "speed": {  # base: metre per second
        "mps": 1.0,
        "kmh": 1 / 3.6,
        "mph": 0.44704,
        "kn": 0.5144444444444445,
        "fps": 0.3048,
    },
    "data": {  # base: byte
        "bit": 0.125,
        "B": 1.0,
        "KB": 1000.0,
        "MB": 1e6,
        "GB": 1e9,
        "TB": 1e12,
        "KiB": 1024.0,
        "MiB": 1048576.0,
        "GiB": 1073741824.0,
        "TiB": 1099511627776.0,
    },
    "time": {  # base: second
        "ms": 0.001,
        "s": 1.0,
        "min": 60.0,
        "h": 3600.0,
        "day": 86400.0,
        "week": 604800.0,
    },
}

_TEMPERATURE_UNITS: Tuple[str, ...] = ("c", "f", "k")

categories: Tuple[str, ...] = tuple(list(_FACTORS.keys()) + ["temperature"])

units: Mapping[str, Tuple[str, ...]] = {
    **{category: tuple(table.keys()) for category, table in _FACTORS.items()},
    "temperature": _TEMPERATURE_UNITS,
}

_ALIASES = {
    "c": ("temperature", "c"),
    "celsius": ("temperature", "c"),
    "°c": ("temperature", "c"),
    "f": ("temperature", "f"),
    "fahrenheit": ("temperature", "f"),
    "°f": ("temperature", "f"),
    "k": ("temperature", "k"),
    "kelvin": ("temperature", "k"),
}


def _normalise(unit: str) -> Tuple[str, str]:
    if not isinstance(unit, str) or not unit.strip():
        raise UnitError("unit must be a non-empty string")
    trimmed = unit.strip()
    if trimmed in _ALIASES:
        return _ALIASES[trimmed]
    lowered = trimmed.lower()
    if lowered in _ALIASES:
        return _ALIASES[lowered]
    for category, table in _FACTORS.items():
        if trimmed in table:
            return category, trimmed
        for key in table:
            if key.lower() == lowered:
                return category, key
    raise UnitError(f"unknown unit: {unit}")


def _to_celsius(value: float, unit: str) -> float:
    if unit == "c":
        return value
    if unit == "f":
        return (value - 32.0) * 5.0 / 9.0
    return value - 273.15


def _from_celsius(value: float, unit: str) -> float:
    if unit == "c":
        return value
    if unit == "f":
        return value * 9.0 / 5.0 + 32.0
    return value + 273.15


def convert(value: float, from_unit: str, to_unit: str) -> float:
    """Convert ``value`` from one unit to another.

    >>> round(convert(5, "km", "mi"), 6)
    3.106856
    >>> convert(100, "c", "f")
    212.0
    """
    try:
        amount = float(value)
    except (TypeError, ValueError) as exc:
        raise TypeError("value must be a finite number") from exc
    if amount != amount or amount in (float("inf"), float("-inf")):
        raise TypeError("value must be a finite number")

    source_category, source_unit = _normalise(from_unit)
    target_category, target_unit = _normalise(to_unit)
    if source_category != target_category:
        raise UnitError(f"cannot convert {source_category} to {target_category}")

    if source_category == "temperature":
        return _from_celsius(_to_celsius(amount, source_unit), target_unit)

    table = _FACTORS[source_category]
    return amount * table[source_unit] / table[target_unit]


def format_bytes(bytes_: float, *, binary: bool = False, decimals: int = 2) -> str:
    """Format a byte count as a human readable size.

    >>> format_bytes(1500)
    '1.5 KB'
    >>> format_bytes(1500, binary=True)
    '1.46 KiB'
    """
    try:
        size = float(bytes_)
    except (TypeError, ValueError) as exc:
        raise TypeError("bytes must be a finite number") from exc
    if size != size or size in (float("inf"), float("-inf")):
        raise TypeError("bytes must be a finite number")

    step = 1024.0 if binary else 1000.0
    labels = ["B", "KiB", "MiB", "GiB", "TiB", "PiB"] if binary else ["B", "KB", "MB", "GB", "TB", "PB"]

    scaled = abs(size)
    index = 0
    while scaled >= step and index < len(labels) - 1:
        scaled /= step
        index += 1

    rounded = scaled if index == 0 else round(scaled, decimals)
    if index == 0:
        rendered = f"{int(rounded)}" if float(rounded).is_integer() else f"{rounded}"
    else:
        rendered = f"{rounded:.{decimals}f}".rstrip("0").rstrip(".")
    return f"{'-' if size < 0 else ''}{rendered} {labels[index]}"

import math

import pytest

from livinglab_unit_utils import categories, convert, format_bytes, units, UnitError


def close(actual, expected, rel=1e-9):
    assert math.isclose(actual, expected, rel_tol=rel), f"{actual} != {expected}"


def test_length():
    close(convert(5, "km", "mi"), 3.1068559611866697)
    close(convert(1, "mi", "km"), 1.609344)
    close(convert(12, "in", "cm"), 30.48)
    close(convert(1, "ft", "in"), 12)
    close(convert(1, "nmi", "m"), 1852)


def test_mass():
    close(convert(1, "lb", "g"), 453.59237)
    close(convert(16, "oz", "lb"), 1)
    close(convert(1, "st", "lb"), 14)


def test_area_and_volume():
    close(convert(1, "acre", "m2"), 4046.8564224)
    close(convert(1, "gal", "l"), 3.785411784)
    close(convert(2, "cup", "ml"), 473.176473)
    close(convert(1, "gal_uk", "l"), 4.54609)


def test_speed():
    close(convert(100, "kmh", "mph"), 62.13711922373339)
    close(convert(1, "kn", "kmh"), 1.852, rel=1e-12)


def test_data():
    close(convert(1, "KiB", "B"), 1024)
    close(convert(1, "MB", "KiB"), 976.5625)
    close(convert(8, "bit", "B"), 1)


def test_time():
    close(convert(1, "week", "h"), 168)
    close(convert(90, "min", "h"), 1.5)


def test_temperature():
    close(convert(100, "c", "f"), 212)
    close(convert(32, "f", "c"), 0)
    close(convert(0, "c", "k"), 273.15)
    close(convert(-40, "c", "f"), convert(-40, "f", "c"))


def test_aliases_and_case():
    close(convert(1, "KM", "Mi"), 0.621371192237334)
    close(convert(212, "Fahrenheit", "celsius"), 100)
    close(convert(1, "GiB", "gib"), 1)


def test_errors():
    with pytest.raises(UnitError):
        convert(1, "km", "kg")
    with pytest.raises(UnitError):
        convert(1, "parsec", "m")
    with pytest.raises(TypeError):
        convert(float("nan"), "m", "km")


def test_format_bytes():
    assert format_bytes(999) == "999 B"
    assert format_bytes(1500) == "1.5 KB"
    assert format_bytes(1500, binary=True) == "1.46 KiB"
    assert format_bytes(0) == "0 B"
    assert format_bytes(-2048) == "-2.05 KB"
    assert format_bytes(1_073_741_824, binary=True, decimals=0) == "1 GiB"


def test_catalogue():
    assert set(categories) == {
        "length",
        "mass",
        "area",
        "volume",
        "speed",
        "data",
        "time",
        "temperature",
    }
    assert all(units[c] for c in categories)
    assert "f" in units["temperature"]

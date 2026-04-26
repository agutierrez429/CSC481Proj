CITY_COORDS = {
    ("san jose", "ca"): (37.3382, -121.8863),
    ("oakland", "ca"): (37.8044, -122.2711),
    ("montclair", "ca"): (34.0775, -117.6898),
    ("carson", "ca"): (33.8317, -118.2820),
    ("paramount", "ca"): (33.8895, -118.1598),
    ("los angeles", "ca"): (34.0522, -118.2437),
}


def get_city_coords(city: str, state: str) -> tuple[float | None, float | None]:
    key = ((city or "").strip().lower(), (state or "").strip().lower())
    return CITY_COORDS.get(key, (None, None))

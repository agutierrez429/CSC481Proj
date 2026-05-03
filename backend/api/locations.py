import logging
from functools import lru_cache

from django.conf import settings

try:
    import requests
except ImportError:
    requests = None

logger = logging.getLogger(__name__)

CITY_COORDS = {
    ("san jose", "ca"): (37.3382, -121.8863),
    ("oakland", "ca"): (37.8044, -122.2711),
    ("montclair", "ca"): (34.0775, -117.6898),
    ("carson", "ca"): (33.8317, -118.2820),
    ("paramount", "ca"): (33.8895, -118.1598),
    ("los angeles", "ca"): (34.0522, -118.2437),
}


def get_city_coords(city: str, state: str) -> tuple[float | None, float | None]:
    city = (city or "").strip()
    state = (state or "").strip()
    if not city or not state:
        return None, None

    key = (city.lower(), state.lower())
    known_coords = CITY_COORDS.get(key)
    if known_coords:
        return known_coords

    if not settings.GEOCODING_ENABLED:
        return None, None

    return geocode_city(city, state)


@lru_cache(maxsize=256)
def geocode_city(city: str, state: str) -> tuple[float | None, float | None]:
    if requests is None:
        logger.warning("Could not geocode %s, %s because requests is not installed.", city, state)
        return None, None

    try:
        response = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={
                "city": city,
                "state": state,
                "country": "United States",
                "countrycodes": "us",
                "format": "jsonv2",
                "limit": 1,
            },
            headers={"User-Agent": settings.GEOCODING_USER_AGENT},
            timeout=settings.GEOCODING_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        results = response.json()
    except (requests.RequestException, ValueError) as exc:
        logger.warning("Could not geocode %s, %s: %s", city, state, exc)
        return None, None

    if not results:
        return None, None

    try:
        return float(results[0]["lat"]), float(results[0]["lon"])
    except (KeyError, TypeError, ValueError):
        return None, None

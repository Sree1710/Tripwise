# utils/emergency_osm.py (replace existing)
import requests
import time
import random
import logging
from django.core.cache import cache

logger = logging.getLogger(__name__)

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://z.overpass.osm.ch/api/interpreter",
    # you can add more mirrors if desired
]

def _build_overpass_query(lat, lng, radius_m=5000):
    return f"""
    [out:json][timeout:10];
    (
      node(around:{radius_m},{lat},{lng})[amenity=hospital];
      node(around:{radius_m},{lat},{lng})[amenity=clinic];
      node(around:{radius_m},{lat},{lng})[amenity=pharmacy];
      node(around:{radius_m},{lat},{lng})[amenity=police];
      node(around:{radius_m},{lat},{lng})[emergency=fire_station];
      way(around:{radius_m},{lat},{lng})[amenity=hospital];
      way(around:{radius_m},{lat},{lng})[amenity=clinic];
      way(around:{radius_m},{lat},{lng})[amenity=pharmacy];
      way(around:{radius_m},{lat},{lng})[amenity=police];
      way(around:{radius_m},{lat},{lng})[emergency=fire_station];
    );
    out center meta;
    """

def _parse_overpass_json(j):
    results = {"hospital": [], "police": [], "pharmacy": [], "fire_station": []}
    elements = j.get("elements", []) if isinstance(j, dict) else []
    for el in elements:
        tags = el.get("tags", {}) or {}
        name = tags.get("name") or tags.get("operator") or "Unnamed"
        if el.get("type") == "node":
            loc = {"lat": el.get("lat"), "lng": el.get("lon")}
        else:
            center = el.get("center") or {}
            loc = {"lat": center.get("lat"), "lng": center.get("lon")}
        cat = None
        amenity = tags.get("amenity")
        emergency = tags.get("emergency")
        if amenity in ("hospital", "clinic"):
            cat = "hospital"
        elif amenity == "police":
            cat = "police"
        elif amenity == "pharmacy":
            cat = "pharmacy"
        elif emergency == "fire_station":
            cat = "fire_station"
        if not cat:
            name_l = name.lower()
            if "hospital" in name_l or "clinic" in name_l:
                cat = "hospital"
            elif "police" in name_l:
                cat = "police"
            elif "pharm" in name_l:
                cat = "pharmacy"
            elif "fire" in name_l:
                cat = "fire_station"
        if cat:
            results[cat].append({
                "id": el.get("id"),
                "name": name,
                "location": loc,
                "tags": tags,
            })
    return results

def osm_emergency_nearby(lat, lng, radius=5000, per_request_timeout=5, max_retries=1, max_total_seconds=8, cache_ttl=3600):
    """
    Fast-fail Overpass query for emergency services.
    - per_request_timeout: seconds for each HTTP request (short)
    - max_retries: retries per endpoint (small)
    - max_total_seconds: overall deadline (function returns after this)
    Returns dict with lists and optional 'error' key on failure.
    """

    cache_key = f"osm_emergency_{round(lat,4)}_{round(lng,4)}_{radius}"
    cached = cache.get(cache_key)
    if cached:
        logger.debug("osm_emergency_nearby: cache hit")
        return cached

    query = _build_overpass_query(lat, lng, radius)
    endpoints = OVERPASS_ENDPOINTS[:]
    random.shuffle(endpoints)

    start_time = time.time()
    last_err = None

    for endpoint in endpoints:
        for attempt in range(0, max_retries + 1):
            # enforce overall deadline
            elapsed = time.time() - start_time
            if elapsed >= max_total_seconds:
                logger.warning("osm_emergency_nearby: overall timeout reached, aborting retries")
                result = {
                    "hospital": [], "police": [], "pharmacy": [], "fire_station": [],
                    "error": "overall timeout reached contacting Overpass"
                }
                cache.set(cache_key, result, 60)  # short negative cache
                return result

            try:
                logger.debug(f"osm_emergency_nearby: POST {endpoint} attempt {attempt+1}")
                resp = requests.post(endpoint, data=query, timeout=per_request_timeout)
                if resp.status_code == 200:
                    j = resp.json()
                    parsed = _parse_overpass_json(j)
                    cache.set(cache_key, parsed, cache_ttl)
                    return parsed
                elif resp.status_code == 429:
                    # rate-limited: short wait then continue to next endpoint
                    last_err = f"429 from {endpoint}"
                    wait = 1 + random.uniform(0, 1)
                    logger.warning(f"Overpass 429; wait {wait}s then trying next endpoint")
                    time.sleep(wait)
                    break  # try next endpoint
                else:
                    # server or client error; try next endpoint quickly
                    last_err = f"{resp.status_code} from {endpoint}"
                    logger.warning(f"Overpass responded {resp.status_code}; trying next endpoint")
                    break
            except requests.RequestException as e:
                last_err = str(e)
                # short exponential-ish backoff but small
                wait = min(1.5 * (attempt + 1) + random.uniform(0, 0.5), 3.0)
                logger.warning(f"Overpass request exception to {endpoint}: {e}. waiting {wait}s (attempt {attempt+1})")
                time.sleep(wait)
                # if next attempt would exceed total timeout, break early
                if time.time() - start_time >= max_total_seconds:
                    logger.warning("osm_emergency_nearby: deadline reached after exception, aborting")
                    break
                continue
        # try next endpoint

    logger.error(f"osm_emergency_nearby: all endpoints failed. last_err={last_err}")
    result = {"hospital": [], "police": [], "pharmacy": [], "fire_station": [], "error": f"overpass failed: {last_err}"}
    cache.set(cache_key, result, 60)  # short negative cache so we don't hammer
    return result

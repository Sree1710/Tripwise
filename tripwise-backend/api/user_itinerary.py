from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.response import Response
from rest_framework import status
from .ml.predict import predict_budget
from .utils.google import get_route_info, get_places
from .utils.weather import get_weather
from .utils.db import get_hidden_spots
from datetime import datetime, timedelta, time
import math
import logging
from django.core.cache import cache
from django.conf import settings
from api.auth import JWTAuthentication
from api.permissions import IsUser
from api.models import UserItinerary
from difflib import SequenceMatcher
import json
from .utils.emergency_osm import osm_emergency_nearby
from django.http import FileResponse
from .utils.pdf_generator import generate_itinerary_pdf

# Set up logging
logger = logging.getLogger(__name__)

# -------------------------
# Caching utility
# -------------------------
def get_cached_or_fetch(cache_key, fetch_function, *args, **kwargs):
    """Get data from cache or fetch from API with caching."""
    cached_data = cache.get(cache_key)
    if cached_data:
        logger.info(f"Cache hit for {cache_key}")
        return cached_data

    try:
        logger.info(f"Fetching fresh data for {cache_key}")
        data = fetch_function(*args, **kwargs)

        # Cache for different durations based on data type
        cache_duration = 300  # 5 minutes default
        if 'weather' in cache_key:
            cache_duration = 1800  # 30 minutes for weather
        elif 'places' in cache_key or 'hidden' in cache_key:
            cache_duration = 3600  # 1 hour for places
        elif 'route' in cache_key:
            cache_duration = 7200  # 2 hours for routes

        cache.set(cache_key, data, cache_duration)
        return data
    except Exception as e:
        logger.error(f"API fetch error for {cache_key}: {e}")
        return None

# -------------------------
# Basic helpers
# -------------------------
def calculate_similarity(str1, str2):
    """Calculate string similarity using SequenceMatcher."""
    return SequenceMatcher(None, str1.lower(), str2.lower()).ratio()

def calculate_distance(loc1, loc2):
    """Calculate distance between two locations using Haversine formula."""
    try:
        lat1, lon1 = float(loc1.get('lat', 0)), float(loc1.get('lng', 0))
        lat2, lon2 = float(loc2.get('lat', 0)), float(loc2.get('lng', 0))

        R = 6371  # Earth's radius in km
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)

        a = (math.sin(dlat/2) * math.sin(dlat/2) +
             math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
             math.sin(dlon/2) * math.sin(dlon/2))
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
        distance_km = R * c

        return distance_km
    except (KeyError, ValueError, TypeError) as e:
        logger.warning(f"Error calculating distance: {e}")
        return 0.0

def is_activity_time_realistic(hour_float, activity_type):
    """Check if activity timing is realistic based on type."""
    if activity_type in ['nature', 'sightseeing', 'adventure', 'attraction']:
        return 7.0 <= hour_float <= 18.0
    elif activity_type == 'restaurant':
        return (7.0 <= hour_float <= 10.0 or
                12.0 <= hour_float <= 15.0 or
                18.0 <= hour_float <= 21.0)
    elif activity_type == 'hotel':
        return hour_float >= 14.0 or hour_float <= 12.0
    elif activity_type == 'travel':
        return 6.0 <= hour_float <= 22.0
    return True

def enforce_daily_time_limits(current_hour, daily_start_hour=8.0):
    """Enforce realistic daily activity limits."""
    max_daily_activity_hours = 10  # Maximum 10 hours of activities
    latest_outdoor_time = 18.0  # No outdoor activities after 6 PM

    if current_hour > latest_outdoor_time:
        return False, "Outdoor activities cannot extend beyond 6 PM"

    if (current_hour - daily_start_hour) > max_daily_activity_hours:
        return False, "Daily activity limit exceeded (10 hours)"

    return True, ""

def schedule_activity_safely(current_hour, activity, activity_type, daily_start_hour=8.0):
    """Schedule activity only if timing is realistic - KEY VALIDATION FUNCTION."""
    activity_time = min(activity.get('avg_time', 2), 3.0)  # Cap at 3 hours
    end_hour = current_hour + activity_time

    if not is_activity_time_realistic(current_hour, activity_type):
        logger.warning(f"BLOCKED: {activity.get('name', 'Unknown')} - unrealistic start time {current_hour:.1f} for {activity_type}")
        return None, current_hour

    if not is_activity_time_realistic(end_hour, activity_type):
        logger.warning(f"BLOCKED: {activity.get('name', 'Unknown')} - would end at unrealistic time {end_hour:.1f} for {activity_type}")
        return None, current_hour

    is_valid, error_msg = enforce_daily_time_limits(current_hour, daily_start_hour)
    if not is_valid:
        logger.warning(f"BLOCKED: {activity.get('name', 'Unknown')} - {error_msg}")
        return None, current_hour

    logger.info(f"APPROVED: {activity.get('name', 'Unknown')} scheduled from {current_hour:.1f} to {end_hour:.1f}")
    return activity_time, end_hour

# -------------------------
# Travel buffer & clustering helpers (NEW)
# -------------------------
def with_travel_buffer(travel_hours, buffer_factor=1.25):
    """Apply a buffer factor to travel time to account for delays (traffic, parking)."""
    try:
        return round(travel_hours * float(buffer_factor), 2)
    except Exception as e:
        logger.warning(f"Error applying travel buffer: {e}")
        return travel_hours

def cluster_day_attractions(start_loc, candidates, max_per_day=4):
    """
    Simple greedy nearest-neighbour clustering:
    - picks the nearest candidate to start_loc, then repeats from that candidate
    - returns up to max_per_day attractions
    Note: does not mutate input list.
    """
    try:
        candidates_copy = [c for c in candidates]  # shallow copy
        chosen = []
        loc = start_loc or {"lat": 0.0, "lng": 0.0}
        for _ in range(min(max_per_day, len(candidates_copy))):
            # compute distances; prefer candidates that have location
            best = None
            best_dist = float('inf')
            for c in candidates_copy:
                c_loc = c.get('location', {})
                dist = calculate_distance(loc, c_loc) if c_loc else float('inf')
                if dist < best_dist:
                    best_dist = dist
                    best = c
            if best is None:
                break
            chosen.append(best)
            candidates_copy.remove(best)
            loc = best.get('location', loc)
        return chosen
    except Exception as e:
        logger.warning(f"Clustering error: {e}")
        # fallback: simple slice
        return candidates[:max_per_day]

# -------------------------
# Weather safety helpers (NEW)
# -------------------------
def weather_is_hazardous(weather_info):
    """
    Heuristic check for hazardous weather.
    Accepts various possible schemas; be defensive:
      - if 'alert' in data and truthy -> hazardous
      - if 'severity' or 'danger' fields indicate high -> hazardous
      - if text description contains keywords -> hazardous
      - if precipitation / wind values exceed thresholds -> hazardous
    Returns (bool, reason_str)
    """
    if not weather_info:
        return False, ""
    try:
        # direct alert field
        if isinstance(weather_info, dict):
            if weather_info.get('alert') or weather_info.get('alerts'):
                return True, "Active weather alert"
            # textual fields
            text = ""
            for key in ('description','summary','weather','event'):
                if key in weather_info and weather_info[key]:
                    text += " " + str(weather_info[key])
            if isinstance(weather_info.get('text'), str):
                text += " " + weather_info['text']
            txt = text.lower()

            keywords = ['storm', 'cyclone', 'hurricane', 'danger', 'severe', 'heavy rain', 'heavy', 'thunder', 'lightning', 'flood', 'snow', 'blizzard', 'hail', 'gale', 'squall']
            for kw in keywords:
                if kw in txt:
                    return True, f"Hazard keyword: {kw}"

            # numeric checks (if present)
            wind = weather_info.get('wind_speed') or weather_info.get('wind') or weather_info.get('wind_kph') or weather_info.get('wind_mph')
            precip = weather_info.get('precipitation') or weather_info.get('precip') or weather_info.get('rain') or weather_info.get('rain_mm')
            # convert if possible
            try:
                if wind:
                    w = float(wind)
                    # treat wind > 60 km/h as hazardous
                    if w > 60:
                        return True, f"High wind: {w}"
                if precip:
                    p = float(precip)
                    # heavy precipitation threshold (mm) - adjust depending on schema
                    if p > 40:
                        return True, f"Heavy precipitation: {p}"
            except Exception:
                pass

        # default safe
        return False, ""
    except Exception as e:
        logger.warning(f"Error evaluating weather hazard: {e}")
        return False, ""

def find_safe_alternative(current_location, attraction_candidates, date_obj):
    """
    Try to find a safe alternative attraction among candidates:
    - prefer indoor types (museum, mall, indoor, temple? restaurants/hotels are acceptable)
    - check weather_is_hazardous for candidate; skip hazardous ones
    - return first safe candidate or None
    """
    if not attraction_candidates:
        return None
    indoor_types = {'museum','mall','indoor','shopping','temple','restaurant','hotel','historical','temple'}
    # sort candidates by proximity to current_location (so alternative is close)
    sorted_candidates = sorted(attraction_candidates, key=lambda a: calculate_distance(current_location, a.get('location', {})))
    for cand in sorted_candidates:
        # prefer indoor types
        if cand.get('type') and cand.get('type').lower() in indoor_types:
            weather_cache_key = f"weather_{cand.get('location', {}).get('lat', 0)}_{cand.get('location', {}).get('lng', 0)}_{date_obj}"
            w = get_cached_or_fetch(weather_cache_key, get_weather, cand.get('location', current_location), date_obj)
            hazardous, reason = weather_is_hazardous(w)
            if not hazardous:
                return cand
    # fallback: try any candidate with safe weather
    for cand in sorted_candidates:
        weather_cache_key = f"weather_{cand.get('location', {}).get('lat', 0)}_{cand.get('location', {}).get('lng', 0)}_{date_obj}"
        w = get_cached_or_fetch(weather_cache_key, get_weather, cand.get('location', current_location), date_obj)
        hazardous, reason = weather_is_hazardous(w)
        if not hazardous:
            return cand
    return None

# -------------------------
# Deduplication (prefer hidden)
# -------------------------
def deduplicate_attractions(attractions, similarity_threshold=0.8):
    """Remove duplicate attractions based on name similarity and location.
       Prefer 'is_hidden' items when duplicates are found.
    """
    if not attractions:
        return []

    unique_attractions = []
    seen_locations = []  # list of (name, location, is_hidden, attraction_ref)

    for attraction in attractions:
        current_name = (attraction.get('name') or "").lower().strip()
        current_location = attraction.get('location', {})
        current_is_hidden = bool(attraction.get('is_hidden', False))

        if not current_name:
            logger.warning(f"Dedupe: skipping attraction with empty name: {attraction}")
            continue

        is_duplicate = False
        replace_index = None

        for idx, (seen_name, seen_location, seen_is_hidden, _) in enumerate(seen_locations):
            name_similarity = calculate_similarity(current_name, seen_name)

            location_distance = float('inf')
            if current_location and seen_location:
                location_distance = calculate_distance(current_location, seen_location)

            if (name_similarity > similarity_threshold or
                location_distance < 0.5 or
                (name_similarity > 0.6 and location_distance < 2.0)):
                # Duplicate detected. Prefer the one that is hidden.
                is_duplicate = True

                # If current is hidden and the seen one is not, replace seen with current
                if current_is_hidden and not seen_is_hidden:
                    replace_index = idx
                break

        if is_duplicate and replace_index is None:
            logger.info(f"Duplicate detected and skipped: '{current_name}'")
            continue

        if replace_index is not None:
            # replace seen with current (hidden replaces non-hidden)
            seen_locations[replace_index] = (current_name, current_location, current_is_hidden, attraction)
            unique_attractions[replace_index] = attraction
        else:
            unique_attractions.append(attraction)
            seen_locations.append((current_name, current_location, current_is_hidden, attraction))

    logger.info(f"Deduplication: {len(attractions)} -> {len(unique_attractions)} attractions")
    return unique_attractions

# -------------------------
# Budget & hotel helpers
# -------------------------
def allocate_budget_realistically(budget, duration):
    """Realistic budget allocation."""
    if duration <= 1:
        return {
            'accommodation': 0,
            'activities': budget * 0.6,
            'meals': budget * 0.4,
            'max_hotel_budget': 0
        }
    else:
        return {
            'accommodation': budget * 0.35,
            'activities': budget * 0.35,
            'meals': budget * 0.3,
            'max_hotel_budget': budget * 0.4
        }

def select_budget_appropriate_hotel(hotels, budget_allocation, duration):
    """Select hotel that fits within budget constraints."""
    if not hotels or duration <= 1:
        return None, 0

    num_nights = max(1, duration - 1)
    max_hotel_budget = budget_allocation['max_hotel_budget']

    affordable_hotels = []
    for hotel in hotels:
        cost_per_night = hotel.get("estimated_cost", 1000)
        total_cost = cost_per_night * num_nights

        if total_cost <= max_hotel_budget:
            rating = hotel.get("rating", 3.0)
            value_score = rating / max(cost_per_night/1000, 1)
            affordable_hotels.append({
                'hotel': hotel,
                'total_cost': total_cost,
                'value_score': value_score
            })

    if not affordable_hotels:
        logger.warning("No hotels within normal budget - trying with extended budget")
        extended_budget = max_hotel_budget * 1.5
        for hotel in hotels:
            cost_per_night = hotel.get("estimated_cost", 1000)
            total_cost = cost_per_night * num_nights

            if total_cost <= extended_budget:
                rating = hotel.get("rating", 3.0)
                value_score = rating / max(cost_per_night/1000, 1)
                affordable_hotels.append({
                    'hotel': hotel,
                    'total_cost': total_cost,
                    'value_score': value_score
                })

    if not affordable_hotels:
        logger.warning("Still no hotels found - selecting cheapest available")
        if hotels:
            cheapest_hotel = min(hotels, key=lambda x: x.get("estimated_cost", 1000))
            total_cost = cheapest_hotel.get("estimated_cost", 1000) * num_nights
            return cheapest_hotel, total_cost
        return None, 0

    best_hotel = max(affordable_hotels, key=lambda x: x['value_score'])
    logger.info(f"Selected hotel: {best_hotel['hotel'].get('name','Unknown')} (₹{best_hotel['total_cost']})")
    return best_hotel['hotel'], best_hotel['total_cost']

# -------------------------
# Travel time & formatting
# -------------------------
def estimate_internal_travel_time(loc1, loc2):
    """Estimate realistic travel time between locations."""
    try:
        distance_km = calculate_distance(loc1, loc2)

        if distance_km < 10:
            avg_speed = 25
        elif distance_km < 50:
            avg_speed = 35
        else:
            avg_speed = 50

        travel_hours = distance_km / avg_speed
        return round(max(0.25, travel_hours), 2)
    except Exception as e:
        logger.warning(f"Error calculating travel time: {e}")
        return 0.5

def format_time_from_float(hour_float):
    """Convert float hours to formatted time string."""
    try:
        hour_float = hour_float % 24
        hours = int(hour_float)
        minutes = int((hour_float * 60) % 60)
        time_obj = time(hour=hours, minute=minutes)
        return time_obj.strftime("%I:%M %p")
    except (ValueError, TypeError) as e:
        logger.warning(f"Error formatting time {hour_float}: {e}")
        return "12:00 PM"

# -------------------------
# Priority & meals helpers
# -------------------------
def get_priority_score(spot, interests):
    """Enhanced priority score favoring hidden places."""
    try:
        base_score = 2 if spot.get("type") in interests else 1

        # Major bonus for hidden places - ONLY from get_hidden_spots
        if spot.get('is_hidden', False):
            base_score += 2.0

        cost = spot.get("estimated_cost", 0)
        if cost > 8000:
            base_score -= 0.5

        return max(0, base_score)
    except Exception as e:
        logger.warning(f"Error calculating priority score: {e}")
        return 1

def schedule_meal(day_wise_itinerary, day_key, meal_type, meal_time, restaurants, meal_budget, total_meal_cost, day_num):
    """Helper function to schedule meals consistently."""
    if not restaurants:
        return total_meal_cost

    restaurant_index = (day_num - 1) % len(restaurants)
    restaurant = restaurants[restaurant_index]

    meal_cost_map = {
        'breakfast': restaurant.get('estimated_cost', 300) * 0.6,
        'lunch': restaurant.get('estimated_cost', 400) * 0.8,
        'dinner': restaurant.get('estimated_cost', 500) * 1.0
    }

    meal_cost = min(meal_cost_map.get(meal_type, 300), meal_budget * 0.15)

    if total_meal_cost + meal_cost <= meal_budget:
        day_wise_itinerary[day_key].append({
            "time": meal_time,
            "activity": f"{meal_type.title()} at {restaurant['name']}",
            "duration_hours": 1.0 if meal_type == 'lunch' else 0.5,
            "type": "restaurant",
            "cost": meal_cost
        })
        total_meal_cost += meal_cost

    return total_meal_cost

# -------------------------
# Request validation
# -------------------------
def validate_request_data(data):
    """Validate incoming request data."""
    required_fields = ["starting_location", "destination", "start_date", "end_date", "budget"]
    missing_fields = [field for field in required_fields if not data.get(field)]

    if missing_fields:
        return False, f"Missing required fields: {', '.join(missing_fields)}"

    try:
        budget = float(data["budget"])
        if budget <= 0:
            return False, "Budget must be a positive number"
        if budget < 1000:
            return False, "Budget too low for realistic travel planning (minimum ₹1000)"
    except (ValueError, TypeError):
        return False, "Invalid budget format"

    try:
        start_date = datetime.strptime(data["start_date"], '%Y-%m-%d').date()
        end_date = datetime.strptime(data["end_date"], '%Y-%m-%d').date()

        if start_date > end_date:
            return False, "Start date must be before end date"
        if start_date < datetime.now().date():
            return False, "Start date cannot be in the past"
        if (end_date - start_date).days > 30:
            return False, "Trip duration cannot exceed 30 days"
    except ValueError:
        return False, "Invalid date format. Use YYYY-MM-DD"

    return True, ""

# -------------------------
# Main API
# -------------------------
@api_view(['POST'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsUser])
def generate_itinerary(request):
    """Generate TRULY realistic travel itinerary with PRECISE timing structure and weather-safe behavior."""
    try:
        user_id = request.auth.get("user_id")
        if not user_id:
            return Response(
                {"error": "Authentication required"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        data = request.data
        logger.info(f"Generating PRECISE itinerary for user {user_id}")

        # Validate request data
        is_valid, error_message = validate_request_data(data)
        if not is_valid:
            return Response(
                {"error": error_message},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Extract parameters
        origin = data["starting_location"].strip()
        destination = data["destination"].strip()
        budget = float(data["budget"])
        interests = data.get("interests", [])
        travel_type = data.get("travel_type", "solo")

        # Parse dates
        start_date = datetime.strptime(data["start_date"], '%Y-%m-%d').date()
        end_date = datetime.strptime(data["end_date"], '%Y-%m-%d').date()
        duration = (end_date - start_date).days + 1

        logger.info(f"Trip: {origin} -> {destination}, {duration} days, ₹{budget}")

        # Budget allocation
        budget_allocation = allocate_budget_realistically(budget, duration)

        # Get ML prediction
        try:
            predicted_budget = predict_budget({
                "destination": destination,
                "duration": duration,
                "travel_type": travel_type,
                "interest": interests[0] if interests else "general"
            })
        except Exception as e:
            logger.warning(f"Budget prediction failed: {e}")
            predicted_budget = budget * 1.1

        # Fetch route info
        route_cache_key = f"route_{hash(origin)}_{hash(destination)}"
        route = get_cached_or_fetch(route_cache_key, get_route_info, origin, destination)
        if not route:
            route = {
                "origin": origin,
                "destination": destination,
                "distance_km": 200,
                "duration_hours": 6.0
            }

        initial_travel_time = min(route.get('duration_hours', 6.0), 12.0)

        # Fetch places
        places_cache_key = f"places_{hash(destination)}_{'_'.join(sorted(interests))}"
        pois = get_cached_or_fetch(places_cache_key, get_places, destination, interests) or []

        hidden_cache_key = f"hidden_{hash(destination)}_{'_'.join(sorted(interests))}"
        hidden = get_cached_or_fetch(hidden_cache_key, get_hidden_spots, destination, interests) or []

        logger.info(f"POIs returned: {len(pois)}, Hidden spots returned: {len(hidden)}")
        logger.debug("Sample POIs (first 5): " + ", ".join([ (p.get('name') or 'NO_NAME') for p in pois[:5] ]))
        logger.debug("Sample Hidden (first 5): " + ", ".join([ (h.get('name') or 'NO_NAME') + (' [has loc]' if h.get('location') else ' [no loc]') for h in hidden[:5] ]))

        # Normalize hidden spot location fields and mark hidden flag
        for spot in hidden:
            loc = spot.get('location') or {}
            # support different field names
            if 'lat' not in loc and 'latitude' in spot:
                loc['lat'] = spot.get('latitude')
            if 'lng' not in loc and 'longitude' in spot:
                loc['lng'] = spot.get('longitude')
            spot['location'] = loc
            spot['is_hidden'] = True

        # --- Merge and deduplicate with hidden priority ---
        merged_by_name = {}
        for spot in hidden + pois:  # hidden first intentionally
            name = (spot.get('name') or "").strip()
            if not name:
                logger.warning(f"Skipping spot without name during merge: {spot}")
                continue
            key = name.lower()
            existing = merged_by_name.get(key)
            if existing and existing.get('is_hidden') and not spot.get('is_hidden'):
                # keep existing hidden
                continue
            merged_by_name[key] = spot

        all_spots = list(merged_by_name.values())
        logger.info(f"Merged spots (after name-key merge): {len(all_spots)}")
        all_spots = deduplicate_attractions(all_spots)

        # Add priority scores
        for spot in all_spots:
            spot['priority_score'] = get_priority_score(spot, interests)

        # Categorize spots
        hotels = [s for s in all_spots if s.get("type") == "hotel"]
        restaurants = sorted([s for s in all_spots if s.get("type") == "restaurant"],
                            key=lambda x: x.get('estimated_cost', 0))
        attractions = sorted([s for s in all_spots if s.get("type") not in ("hotel", "restaurant")],
                           key=lambda x: -x.get('priority_score', 0))

        # Choose representative location for destination weather checks:
        rep_loc = None
        if hotels:
            rep_loc = hotels[0].get('location')
        elif all_spots:
            rep_loc = all_spots[0].get('location')
        else:
            rep_loc = {"lat": route.get('origin_lat', 0) if route.get('origin_lat') else 10.0, "lng": route.get('origin_lng', 0) if route.get('origin_lng') else 77.0}

        # -------------------------
        # Global destination weather safety check
        # -------------------------
        weather_warnings = []
        hazardous_days = 0
        total_days_checked = 0
        for day_offset in range(duration):
            check_date = start_date + timedelta(days=day_offset)
            weather_cache_key = f"weather_dest_{hash(destination)}_{check_date}"
            w = get_cached_or_fetch(weather_cache_key, get_weather, rep_loc, check_date)
            hazardous, reason = weather_is_hazardous(w)
            total_days_checked += 1
            if hazardous:
                hazardous_days += 1
                weather_warnings.append({"date": check_date.isoformat(), "reason": reason})

        # If more than half the days are hazardous, or any day has an 'Active weather alert', refuse
        active_alert = any(warn.get('reason') == "Active weather alert" for warn in weather_warnings)
        travel_safe = True
        if active_alert or (total_days_checked > 0 and hazardous_days / total_days_checked >= 0.5):
            # Not safe to travel overall
            travel_safe = False
            msg = "Destination weather is hazardous during the trip dates. Travel not recommended."
            logger.warning(msg + f" Warnings: {weather_warnings}")
            return Response({
                "status": "unsafe_weather",
                "travel_safe": False,
                "weather_warnings": weather_warnings,
                "message": msg
            }, status=status.HTTP_400_BAD_REQUEST)

        # Hotel selection
        chosen_hotel, hotel_cost_total = select_budget_appropriate_hotel(
            hotels, budget_allocation, duration
        )

        # Calculate remaining budget for activities
        remaining_budget = budget - hotel_cost_total
        if remaining_budget <= 0:
            return Response({
                "error": f"Budget insufficient after accommodation costs (₹{hotel_cost_total}). Increase budget or reduce trip duration."
            }, status=status.HTTP_400_BAD_REQUEST)

        activity_budget = remaining_budget * 0.6
        meal_budget = remaining_budget * 0.4
        # Build PRECISE day-wise itinerary following EXACT structure
        day_wise_itinerary = {}
        total_activity_cost = 0
        total_meal_cost = 0
        hidden_gems_count = 0
        current_location = {"lat": 10.0, "lng": 77.0}

        globally_scheduled_activities = set()

        for day_num in range(1, duration + 1):
            day_key = f"Day {day_num}"
            day_wise_itinerary[day_key] = []
            scheduled_today = set()
            activity_date = start_date + timedelta(days=day_num - 1)

            # PRECISE STRUCTURE IMPLEMENTATION

            # Day 1: 08:00 AM Travel → 03:50 PM Check-in → 04:30 PM Evening Activity → 07:00 PM Dinner → 09:00 PM Stay
            if day_num == 1:
                current_hour = 8.0  # 08:00 AM

                # 08:00 AM - Travel from Origin to Destination
                day_wise_itinerary[day_key].append({
                    "time": "08:00 AM",
                    "activity": f"Travel from {origin} to {destination}",
                    "duration_hours": initial_travel_time,
                    "type": "travel",
                    "description": f"Distance: {route.get('distance_km', 'N/A')} km"
                })

                arrival_time = current_hour + initial_travel_time

                # Check-in time (will be around 03:50 PM if travel is ~8 hours)
                if chosen_hotel and arrival_time >= 14.0:
                    check_in_time = max(arrival_time, 14.0)  # Standard 2 PM earliest check-in
                    day_wise_itinerary[day_key].append({
                        "time": format_time_from_float(check_in_time),
                        "activity": f"Check-in at {chosen_hotel['name']}",
                        "duration_hours": 0.5,
                        "type": "hotel",
                        "cost": 0
                    })
                    current_hour = check_in_time + 0.5
                    current_location = chosen_hotel.get('location', current_location)
                else:
                    current_hour = arrival_time

                # --- NEW: Schedule lunch on Day 1 if arrival/check-in allows ---
                try:
                    # If arriving before or around lunch, schedule lunch.
                    # Heuristic:
                    #  - If current_hour <= 12.0 -> schedule lunch at 12:00
                    #  - If 12.0 < current_hour <= 15.0 -> schedule lunch at current_hour
                    #  - Otherwise skip lunch for Day 1
                    if current_hour <= 15.0 and restaurants:
                        if current_hour <= 12.0:
                            lunch_start = 12.0
                        else:
                            lunch_start = current_hour
                        if lunch_start <= 15.0:
                            lunch_time_str = format_time_from_float(lunch_start)
                            total_meal_cost = schedule_meal(
                                day_wise_itinerary, day_key, 'lunch', lunch_time_str,
                                restaurants, meal_budget, total_meal_cost, day_num
                            )
                            # Advance current_hour by approx meal duration (1 hour)
                            current_hour = max(current_hour, lunch_start) + 1.0
                except Exception as e:
                    logger.warning(f"Failed to schedule Day 1 lunch: {e}")

                # 04:30 PM - Evening Activity (if attractions available)
                if attractions and current_hour <= 16.5:
                    # cluster attractions near current location for evening choice
                    available_attractions = [a for a in attractions if a['name'] not in globally_scheduled_activities]
                    evening_candidates = cluster_day_attractions(current_location, available_attractions, max_per_day=1)
                    for attraction in evening_candidates:
                        if attraction['name'] in globally_scheduled_activities:
                            continue

                        # Check weather for this attraction on the activity_date
                        weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                        w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)
                        hazardous, reason = weather_is_hazardous(w)
                        if hazardous:
                            # find safe alternative
                            logger.info(f"Attraction {attraction.get('name')} hazardous ({reason}) on {activity_date}, searching alternatives")
                            alt = find_safe_alternative(current_location, [a for a in available_attractions if a != attraction], activity_date)
                            if alt:
                                logger.info(f"Switching to safe alternative {alt.get('name')}")
                                attraction = alt
                            else:
                                # skip this attraction
                                logger.info(f"No safe alternative found for {attraction.get('name')} on {activity_date}; skipping")
                                day_wise_itinerary[day_key].append({
                                    "time": format_time_from_float(max(current_hour, 16.5)),
                                    "activity": f"Skipped {attraction.get('name')} due to weather: {reason}",
                                    "duration_hours": 0,
                                    "type": "note",
                                    "description": f"Weather: {reason}"
                                })
                                continue

                        activity_start = max(current_hour, 16.5)  # Force 04:30 PM start
                        activity_time, new_hour = schedule_activity_safely(
                            activity_start, attraction, attraction.get('type', 'attraction'), 8.0
                        )

                        if activity_time is not None:
                            # Add travel time (with buffer)
                            travel_time = estimate_internal_travel_time(
                                current_location, attraction.get('location', current_location)
                            )
                            travel_time = with_travel_buffer(travel_time)

                            if travel_time > 0.2:
                                day_wise_itinerary[day_key].append({
                                    "time": format_time_from_float(activity_start),
                                    "activity": f"Travel to {attraction['name']}",
                                    "duration_hours": travel_time,
                                    "type": "travel"
                                })
                                activity_start += travel_time

                            # Add weather info (already fetched possibly)
                            if not w:
                                weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                                w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)

                            activity_entry = {
                                "time": format_time_from_float(activity_start),
                                "activity": attraction['name'],
                                "duration_hours": activity_time,
                                "type": attraction.get('type', 'attraction'),
                                "cost": attraction.get("estimated_cost", 0),
                                "description": attraction.get("description", ""),
                                "rating": attraction.get("rating", 0)
                            }

                            # ONLY mark as hidden gem if from get_hidden_spots
                            if attraction.get('is_hidden', False):
                                activity_entry["is_hidden_gem"] = True
                                activity_entry["description"] += " [Hidden Gem]"
                                hidden_gems_count += 1

                            if w:
                                activity_entry["weather"] = w

                            day_wise_itinerary[day_key].append(activity_entry)
                            total_activity_cost += attraction.get("estimated_cost", 0)
                            current_location = attraction.get('location', current_location)

                            globally_scheduled_activities.add(attraction['name'])
                            break

                # 07:00 PM - Dinner at Restaurant (dynamic: use current_hour if later)
                preferred_dinner_hour = 19.0
                dinner_hour = max(preferred_dinner_hour, current_hour + 0.25)
                dinner_time_str = format_time_from_float(dinner_hour)
                total_meal_cost = schedule_meal(
                    day_wise_itinerary, day_key, 'dinner', dinner_time_str,
                    restaurants, meal_budget, total_meal_cost, day_num
                )

                # 09:00 PM - Stay at Hotel
                if chosen_hotel:
                    day_wise_itinerary[day_key].append({
                        "time": "09:00 PM",
                        "activity": f"Stay at {chosen_hotel['name']}",
                        "type": "hotel",
                        "description": f"Night {day_num} accommodation"
                    })

            # Day 2 to Last Day-1: PRECISE Structure
            elif day_num < duration:
                # 07:30 AM - Breakfast at Restaurant (dynamic: if current_hour exists, use it)
                current_hour = 7.0
                breakfast_hour = max(7.5, current_hour + 0.0)
                breakfast_time_str = format_time_from_float(breakfast_hour)
                total_meal_cost = schedule_meal(
                    day_wise_itinerary, day_key, 'breakfast', breakfast_time_str,
                    restaurants, meal_budget, total_meal_cost, day_num
                )

                # Get available attractions for this day
                available_attractions = [a for a in attractions if a['name'] not in globally_scheduled_activities]
                # CLUSTER attractions near current_location to reduce travel
                day_attractions = cluster_day_attractions(current_location, available_attractions, max_per_day=4)

                # 08:30 AM - Morning Activity 1
                if len(day_attractions) > 0:
                    attraction = day_attractions[0]

                    # Check weather before scheduling
                    weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                    w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)
                    hazardous, reason = weather_is_hazardous(w)
                    if hazardous:
                        logger.info(f"Morning attraction {attraction.get('name')} hazardous ({reason}) on {activity_date}; seeking alternative")
                        alt = find_safe_alternative(current_location, [a for a in day_attractions if a != attraction], activity_date)
                        if alt:
                            attraction = alt
                        else:
                            day_wise_itinerary[day_key].append({
                                "time": "08:30 AM",
                                "activity": f"Skipped {attraction.get('name')} due to weather: {reason}",
                                "duration_hours": 0,
                                "type": "note",
                                "description": f"Weather: {reason}"
                            })
                            # continue to next slot
                            attraction = None

                    if attraction:
                        activity_time, new_hour = schedule_activity_safely(
                            8.5, attraction, attraction.get('type', 'attraction'), 8.0
                        )

                        if activity_time is not None:
                            travel_time = estimate_internal_travel_time(
                                current_location, attraction.get('location', current_location)
                            )
                            travel_time = with_travel_buffer(travel_time)

                            if travel_time > 0.2:
                                day_wise_itinerary[day_key].append({
                                    "time": "08:30 AM",
                                    "activity": f"Travel to {attraction['name']}",
                                    "duration_hours": travel_time,
                                    "type": "travel"
                                })

                            if not w:
                                weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                                w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)

                            activity_entry = {
                                "time": "08:30 AM",
                                "activity": attraction['name'],
                                "duration_hours": activity_time,
                                "type": attraction.get('type', 'attraction'),
                                "cost": attraction.get("estimated_cost", 0),
                                "description": attraction.get("description", ""),
                                "rating": attraction.get("rating", 0)
                            }

                            if attraction.get('is_hidden', False):
                                activity_entry["is_hidden_gem"] = True
                                activity_entry["description"] += " [Hidden Gem]"
                                hidden_gems_count += 1

                            if w:
                                activity_entry["weather"] = w

                            day_wise_itinerary[day_key].append(activity_entry)
                            total_activity_cost += attraction.get("estimated_cost", 0)
                            current_location = attraction.get('location', current_location)
                            globally_scheduled_activities.add(attraction['name'])

                # 11:00 AM - Morning Activity 2 (if available)
                if len(day_attractions) > 1:
                    attraction = day_attractions[1]

                    # weather check
                    weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                    w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)
                    hazardous, reason = weather_is_hazardous(w)
                    if hazardous:
                        logger.info(f"Midday attraction {attraction.get('name')} hazardous ({reason}); seeking alternative")
                        alt = find_safe_alternative(current_location, [a for a in day_attractions if a != attraction], activity_date)
                        if alt:
                            attraction = alt
                        else:
                            day_wise_itinerary[day_key].append({
                                "time": "11:00 AM",
                                "activity": f"Skipped {attraction.get('name')} due to weather: {reason}",
                                "duration_hours": 0,
                                "type": "note",
                                "description": f"Weather: {reason}"
                            })
                            attraction = None

                    if attraction:
                        activity_time, new_hour = schedule_activity_safely(
                            11.0, attraction, attraction.get('type', 'attraction'), 8.0
                        )

                        if activity_time is not None:
                            travel_time = estimate_internal_travel_time(
                                current_location, attraction.get('location', current_location)
                            )
                            travel_time = with_travel_buffer(travel_time)

                            if travel_time > 0.2:
                                day_wise_itinerary[day_key].append({
                                    "time": "11:00 AM",
                                    "activity": f"Travel to {attraction['name']}",
                                    "duration_hours": travel_time,
                                    "type": "travel"
                                })

                            if not w:
                                weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                                w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)

                            activity_entry = {
                                "time": "11:00 AM",
                                "activity": attraction['name'],
                                "duration_hours": activity_time,
                                "type": attraction.get('type', 'attraction'),
                                "cost": attraction.get("estimated_cost", 0),
                                "description": attraction.get("description", ""),
                                "rating": attraction.get("rating", 0)
                            }

                            if attraction.get('is_hidden', False):
                                activity_entry["is_hidden_gem"] = True
                                activity_entry["description"] += " [Hidden Gem]"
                                hidden_gems_count += 1

                            if w:
                                activity_entry["weather"] = w

                            day_wise_itinerary[day_key].append(activity_entry)
                            total_activity_cost += attraction.get("estimated_cost", 0)
                            current_location = attraction.get('location', current_location)
                            globally_scheduled_activities.add(attraction['name'])

                # 12:00 PM - Lunch at Restaurant (dynamic)
                try:
                    lunch_anchor = new_hour if 'new_hour' in locals() and new_hour else 12.0
                except:
                    lunch_anchor = 12.0
                lunch_hour = max(12.0, lunch_anchor + 0.25)
                lunch_time_str = format_time_from_float(lunch_hour)
                total_meal_cost = schedule_meal(
                    day_wise_itinerary, day_key, 'lunch', lunch_time_str,
                    restaurants, meal_budget, total_meal_cost, day_num
                )

                # 01:00 PM - Afternoon Activity 1
                if len(day_attractions) > 2:
                    attraction = day_attractions[2]

                    weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                    w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)
                    hazardous, reason = weather_is_hazardous(w)
                    if hazardous:
                        logger.info(f"Afternoon attraction {attraction.get('name')} hazardous ({reason}); seeking alternative")
                        alt = find_safe_alternative(current_location, [a for a in day_attractions if a != attraction], activity_date)
                        if alt:
                            attraction = alt
                        else:
                            day_wise_itinerary[day_key].append({
                                "time": "01:00 PM",
                                "activity": f"Skipped {attraction.get('name')} due to weather: {reason}",
                                "duration_hours": 0,
                                "type": "note",
                                "description": f"Weather: {reason}"
                            })
                            attraction = None

                    if attraction:
                        activity_time, new_hour = schedule_activity_safely(
                            13.0, attraction, attraction.get('type', 'attraction'), 8.0
                        )

                        if activity_time is not None:
                            travel_time = estimate_internal_travel_time(
                                current_location, attraction.get('location', current_location)
                            )
                            travel_time = with_travel_buffer(travel_time)

                            if travel_time > 0.2:
                                day_wise_itinerary[day_key].append({
                                    "time": "01:00 PM",
                                    "activity": f"Travel to {attraction['name']}",
                                    "duration_hours": travel_time,
                                    "type": "travel"
                                })

                            if not w:
                                weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                                w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)

                            activity_entry = {
                                "time": "01:00 PM",
                                "activity": attraction['name'],
                                "duration_hours": activity_time,
                                "type": attraction.get('type', 'attraction'),
                                "cost": attraction.get("estimated_cost", 0),
                                "description": attraction.get("description", ""),
                                "rating": attraction.get("rating", 0)
                            }

                            if attraction.get('is_hidden', False):
                                activity_entry["is_hidden_gem"] = True
                                activity_entry["description"] += " [Hidden Gem]"
                                hidden_gems_count += 1

                            if w:
                                activity_entry["weather"] = w

                            day_wise_itinerary[day_key].append(activity_entry)
                            total_activity_cost += attraction.get("estimated_cost", 0)
                            current_location = attraction.get('location', current_location)
                            globally_scheduled_activities.add(attraction['name'])

                # 04:00 PM - Afternoon Activity 2 (if available)
                if len(day_attractions) > 3:
                    attraction = day_attractions[3]

                    weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                    w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)
                    hazardous, reason = weather_is_hazardous(w)
                    if hazardous:
                        logger.info(f"Late-afternoon attraction {attraction.get('name')} hazardous ({reason}); seeking alternative")
                        alt = find_safe_alternative(current_location, [a for a in day_attractions if a != attraction], activity_date)
                        if alt:
                            attraction = alt
                        else:
                            day_wise_itinerary[day_key].append({
                                "time": "04:00 PM",
                                "activity": f"Skipped {attraction.get('name')} due to weather: {reason}",
                                "duration_hours": 0,
                                "type": "note",
                                "description": f"Weather: {reason}"
                            })
                            attraction = None

                    if attraction:
                        activity_time, new_hour = schedule_activity_safely(
                            16.0, attraction, attraction.get('type', 'attraction'), 8.0
                        )

                        if activity_time is not None:
                            travel_time = estimate_internal_travel_time(
                                current_location, attraction.get('location', current_location)
                            )
                            travel_time = with_travel_buffer(travel_time)

                            if travel_time > 0.2:
                                day_wise_itinerary[day_key].append({
                                    "time": "04:00 PM",
                                    "activity": f"Travel to {attraction['name']}",
                                    "duration_hours": travel_time,
                                    "type": "travel"
                                })

                            if not w:
                                weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                                w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)

                            activity_entry = {
                                "time": "04:00 PM",
                                "activity": attraction['name'],
                                "duration_hours": activity_time,
                                "type": attraction.get('type', 'attraction'),
                                "cost": attraction.get("estimated_cost", 0),
                                "description": attraction.get("description", ""),
                                "rating": attraction.get("rating", 0)
                            }

                            if attraction.get('is_hidden', False):
                                activity_entry["is_hidden_gem"] = True
                                activity_entry["description"] += " [Hidden Gem]"
                                hidden_gems_count += 1

                            if w:
                                activity_entry["weather"] = w

                            day_wise_itinerary[day_key].append(activity_entry)
                            total_activity_cost += attraction.get("estimated_cost", 0)
                            current_location = attraction.get('location', current_location)
                            globally_scheduled_activities.add(attraction['name'])

                # 07:00 PM - Dinner at Restaurant (dynamic)
                try:
                    dinner_anchor = new_hour if 'new_hour' in locals() and new_hour else 19.0
                except:
                    dinner_anchor = 19.0
                dinner_hour = max(19.0, dinner_anchor + 0.25)
                dinner_time_str = format_time_from_float(dinner_hour)
                total_meal_cost = schedule_meal(
                    day_wise_itinerary, day_key, 'dinner', dinner_time_str,
                    restaurants, meal_budget, total_meal_cost, day_num
                )

                # 09:00 PM - Stay at Hotel
                if chosen_hotel:
                    day_wise_itinerary[day_key].append({
                        "time": "09:00 PM",
                        "activity": f"Stay at {chosen_hotel['name']}",
                        "type": "hotel",
                        "description": f"Night {day_num} accommodation"
                    })
            # Last Day: 07:30 AM Breakfast → 08:30 AM Check out → 09:00 AM Final Activity → 12:00 PM Lunch → 02:00 PM Departure → Arrival
            else:
                # 07:30 AM - Breakfast at Restaurant (dynamic)
                breakfast_hour = 7.5
                breakfast_time_str = format_time_from_float(breakfast_hour)
                total_meal_cost = schedule_meal(
                    day_wise_itinerary, day_key, 'breakfast', breakfast_time_str,
                    restaurants, meal_budget, total_meal_cost, day_num
                )

                # 08:30 AM - Check out from Hotel
                if chosen_hotel:
                    day_wise_itinerary[day_key].append({
                        "time": "08:30 AM",
                        "activity": f"Check out from {chosen_hotel['name']}",
                        "duration_hours": 0.5,
                        "type": "hotel",
                        "cost": 0
                    })

                # 09:00 AM - Final Morning Activity
                remaining_attractions = [a for a in attractions if a['name'] not in globally_scheduled_activities]
                if remaining_attractions:
                    final_candidates = cluster_day_attractions(current_location, remaining_attractions, max_per_day=1)
                    if final_candidates:
                        attraction = final_candidates[0]

                        weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                        w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)
                        hazardous, reason = weather_is_hazardous(w)
                        if hazardous:
                            alt = find_safe_alternative(current_location, [a for a in remaining_attractions if a != attraction], activity_date)
                            if alt:
                                attraction = alt
                            else:
                                day_wise_itinerary[day_key].append({
                                    "time": "09:00 AM",
                                    "activity": f"Skipped {attraction.get('name')} due to weather: {reason}",
                                    "duration_hours": 0,
                                    "type": "note",
                                    "description": f"Weather: {reason}"
                                })
                                attraction = None

                        if attraction:
                            activity_time, new_hour = schedule_activity_safely(
                                9.0, attraction, attraction.get('type', 'attraction'), 8.0
                            )

                            if activity_time is not None:
                                travel_time = estimate_internal_travel_time(
                                    current_location, attraction.get('location', current_location)
                                )
                                travel_time = with_travel_buffer(travel_time)

                                if travel_time > 0.2:
                                    day_wise_itinerary[day_key].append({
                                        "time": "09:00 AM",
                                        "activity": f"Travel to {attraction['name']}",
                                        "duration_hours": travel_time,
                                        "type": "travel"
                                    })

                                if not w:
                                    weather_cache_key = f"weather_{attraction.get('location', {}).get('lat', 0)}_{attraction.get('location', {}).get('lng', 0)}_{activity_date}"
                                    w = get_cached_or_fetch(weather_cache_key, get_weather, attraction.get('location', current_location), activity_date)

                                activity_entry = {
                                    "time": "09:00 AM",
                                    "activity": attraction['name'],
                                    "duration_hours": activity_time,
                                    "type": attraction.get('type', 'attraction'),
                                    "cost": attraction.get("estimated_cost", 0),
                                    "description": attraction.get("description", ""),
                                    "rating": attraction.get("rating", 0)
                                }

                                if attraction.get('is_hidden', False):
                                    activity_entry["is_hidden_gem"] = True
                                    activity_entry["description"] += " [Hidden Gem]"
                                    hidden_gems_count += 1

                                if w:
                                    activity_entry["weather"] = w

                                day_wise_itinerary[day_key].append(activity_entry)
                                total_activity_cost += attraction.get("estimated_cost", 0)
                                globally_scheduled_activities.add(attraction['name'])

                # 12:00 PM - Lunch at Restaurant (dynamic)
                lunch_time_str = format_time_from_float(12.0)
                total_meal_cost = schedule_meal(
                    day_wise_itinerary, day_key, 'lunch', lunch_time_str,
                    restaurants, meal_budget, total_meal_cost, day_num
                )

                # 02:00 PM - Departure from Destination
                day_wise_itinerary[day_key].append({
                    "time": "02:00 PM",
                    "activity": f"Departure from {destination}",
                    "duration_hours": initial_travel_time,
                    "type": "travel",
                    "description": f"Return journey to {origin}"
                })

                # Calculate arrival time (e.g., 02:00 PM + 7.84 hours = 09:50 PM)
                departure_hour = 14.0  # 2:00 PM
                arrival_hour = departure_hour + initial_travel_time

                day_wise_itinerary[day_key].append({
                    "time": format_time_from_float(arrival_hour),
                    "activity": f"Arrival at {origin}",
                    "duration_hours": 0,
                    "type": "arrival",
                    "description": "End of trip"
                })

        # Calculate final totals
        total_cost = hotel_cost_total + total_activity_cost + total_meal_cost

        if total_cost > budget * 1.1:
            logger.error(f"BUDGET SIGNIFICANTLY EXCEEDED: ₹{total_cost} > ₹{budget}")
            return Response({
                "error": f"Unable to create itinerary within reasonable budget. Total cost: ₹{total_cost}, Budget: ₹{budget}. Please increase budget significantly."
            }, status=status.HTTP_400_BAD_REQUEST)

        # Alternative options
        remaining_attractions = [a for a in attractions
                               if a['name'] not in globally_scheduled_activities][:10]
        alternative_hotels = [h for h in hotels if h != chosen_hotel][:5]

        # Emergency services lookup using OSM (safe addition)
        loc = chosen_hotel.get("location", current_location) if chosen_hotel else current_location
        emergency = {}
        try:
            if isinstance(loc, dict) and loc.get("lat") is not None and loc.get("lng") is not None:
                emergency = osm_emergency_nearby(loc["lat"], loc["lng"], radius=5000)
        except Exception as e:
            logger.error(f"Emergency lookup failed: {e}")
            emergency = {}

        # Response data
        response_data = {
            "user_id": user_id,
            "day_wise_itinerary": day_wise_itinerary,
            "hotel_details": {
                "name": chosen_hotel["name"] if chosen_hotel else None,
                "cost_per_night": chosen_hotel.get("estimated_cost", 0) if chosen_hotel else 0,
                "total_nights": max(1, duration - 1),
                "total_cost": hotel_cost_total,
                "rating": chosen_hotel.get("rating", 0) if chosen_hotel else 0,
                "location": chosen_hotel.get("location", {}) if chosen_hotel else {}
            } if chosen_hotel else None,
            "alternatives": {
                "hotels": alternative_hotels,
                "attractions": remaining_attractions
            },
            "cost_breakdown": {
                "accommodation": hotel_cost_total,
                "activities": total_activity_cost,
                "meals": total_meal_cost,
                "total": total_cost
            },
            "summary": {
                "total_days": duration,
                "start_date": start_date.strftime('%Y-%m-%d'),
                "end_date": end_date.strftime('%Y-%m-%d'),
                "proposed_budget": budget,
                "predicted_budget": predicted_budget,
                "actual_cost": round(total_cost),
                "savings": max(0, budget - total_cost),
                "destination": destination,
                "origin": origin,
                "total_attractions": len(globally_scheduled_activities),
                "hidden_gems_count": hidden_gems_count,
                "budget_utilization": round((total_cost / budget) * 100, 1) if budget > 0 else 0,
                "realistic_schedule": True,
                "timing_validated": True,
                "no_duplicates": True,
                "precise_structure": True,
                "travel_safe": True
            },
            "route_info": route,
            "emergency": emergency,
            "weather_warnings": weather_warnings,
            "status": "success",
            "generated_at": datetime.now().isoformat()
        }

        # Save to MongoDB
        try:
            user_itinerary = UserItinerary(user_id=user_id, itinerary_data=response_data)
            user_itinerary.save()
            logger.info(f"PRECISE itinerary saved for user {user_id}")
        except Exception as e:
            logger.error(f"Failed to save itinerary: {e}")

        logger.info(f"PRECISE itinerary generated: {len(globally_scheduled_activities)} unique attractions, "
                   f"₹{total_cost}, {hidden_gems_count} hidden gems, {response_data['summary']['budget_utilization']}% budget used")

        return Response(response_data, status=status.HTTP_200_OK)

    except Exception as e:
        logger.error(f"Error generating PRECISE itinerary: {str(e)}", exc_info=True)
        return Response(
            {"error": "An unexpected error occurred while generating the itinerary. Please try again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsUser])
def suggest_safer_dates(request):
    """
    Suggest safer date ranges when backend flagged unsafe weather.
    Expects same payload fields as generate_itinerary:
      - starting_location, destination, start_date, end_date, budget, interests, travel_type
    Response: list of suggestions: [{start_date, end_date, days_offset, safe(boolean), reasons[]}, ...]
    """
    try:
        user_id = request.auth.get("user_id")
        if not user_id:
            return Response({"error": "Authentication required"}, status=status.HTTP_401_UNAUTHORIZED)

        data = request.data or {}
        # Validate minimal fields (reuse validate_request_data where useful but allow start/end to be changed)
        required = ["starting_location", "destination", "start_date", "end_date"]
        missing = [f for f in required if not data.get(f)]
        if missing:
            return Response({"error": f"Missing fields: {', '.join(missing)}"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            orig_start = datetime.strptime(data["start_date"], "%Y-%m-%d").date()
            orig_end = datetime.strptime(data["end_date"], "%Y-%m-%d").date()
        except Exception:
            return Response({"error": "Invalid date format. Use YYYY-MM-DD"}, status=status.HTTP_400_BAD_REQUEST)

        duration_days = (orig_end - orig_start).days + 1
        if duration_days <= 0:
            return Response({"error": "Invalid date range"}, status=status.HTTP_400_BAD_REQUEST)

        destination = data["destination"].strip()
        interests = data.get("interests", [])
        # Determine representative location (reuse logic from generate_itinerary)
        # Quick attempt: use get_places/get_hidden_spots to find hotels/locations; else fallback lat/lng defaults
        # We'll call get_places once to find a representative location; cache key short-lived
        places_cache_key = f"places_{hash(destination)}_{'_'.join(sorted(interests))}"
        pois = get_cached_or_fetch(places_cache_key, get_places, destination, interests) or []
        hidden_cache_key = f"hidden_{hash(destination)}_{'_'.join(sorted(interests))}"
        hidden = get_cached_or_fetch(hidden_cache_key, get_hidden_spots, destination, interests) or []

        all_spots = (hidden + pois) if (hidden or pois) else []
        rep_loc = None
        if all_spots:
            # prefer hotels then first spot
            hotels = [s for s in all_spots if s.get("type") == "hotel" and s.get("location")]
            if hotels:
                rep_loc = hotels[0].get("location")
            else:
                rep_loc = all_spots[0].get("location", None)
        # fallback
        if not rep_loc:
            rep_loc = {"lat": 10.0, "lng": 77.0}

        # Config: how many shifts / how far to check
        MAX_SHIFT_DAYS = 5  # check +1 .. +5 days by default
        suggestions = []

        for shift in range(1, MAX_SHIFT_DAYS + 1):
            new_start = orig_start + timedelta(days=shift)
            new_end = new_start + timedelta(days=duration_days - 1)
            hazardous_days = 0
            reasons = []
            any_active_alert = False

            for offset in range(duration_days):
                check_date = new_start + timedelta(days=offset)
                weather_cache_key = f"weather_dest_{hash(destination)}_{check_date}"
                w = get_cached_or_fetch(weather_cache_key, get_weather, rep_loc, check_date)
                hazardous, reason = weather_is_hazardous(w)
                if hazardous:
                    hazardous_days += 1
                    reasons.append({"date": check_date.isoformat(), "reason": reason})
                    if reason == "Active weather alert" or (isinstance(w, dict) and (w.get("alert") or w.get("alerts"))):
                        any_active_alert = True

            # Heuristic: safe if no hazardous days OR only 1 minor day (here we treat any hazardous day as warning)
            safe = (hazardous_days == 0)
            # include a score for sorting: prefer zero hazardous days, then fewer hazardous days, then no active alerts
            score = (0 if hazardous_days == 0 else 1) + (1 if any_active_alert else 0) + hazardous_days

            suggestions.append({
                "days_offset": shift,
                "start_date": new_start.isoformat(),
                "end_date": new_end.isoformat(),
                "duration": duration_days,
                "hazardous_days": hazardous_days,
                "active_alert": any_active_alert,
                "safe": safe,
                "reasons": reasons,
                "score": score
            })

        # Sort suggestions by score ascending (best first)
        suggestions_sorted = sorted(suggestions, key=lambda x: (x["score"], x["days_offset"]))

        return Response({
            "status": "ok",
            "origin_start_date": orig_start.isoformat(),
            "origin_end_date": orig_end.isoformat(),
            "suggestions": suggestions_sorted
        }, status=status.HTTP_200_OK)

    except Exception as e:
        logger.error(f"Error in suggest_safer_dates: {e}", exc_info=True)
        return Response({"error": "Internal error while generating suggestions"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsUser])
def user_itineraries(request):
    """
    Return list of itineraries saved by the current user.
    """
    try:
        user_id = request.auth.get("user_id")
        if not user_id:
            return Response({"error": "Authentication required"}, status=status.HTTP_401_UNAUTHORIZED)

        itineraries = UserItinerary.objects.filter(user_id=user_id).order_by("-created_at")
        result = []
        for it in itineraries:
            data = it.itinerary_data or {}
            summary = data.get("summary", {})
            result.append({
                "id": str(it.id),
                "destination": summary.get("destination"),
                "origin": summary.get("origin"),
                "start_date": summary.get("start_date"),
                "end_date": summary.get("end_date"),
                "total_days": summary.get("total_days"),
                "status": data.get("status", "saved"),
                "actual_cost": summary.get("actual_cost"),
                "generated_at": data.get("generated_at"),
            })

        return Response({"status": "ok", "itineraries": result}, status=status.HTTP_200_OK)
    except Exception as e:
        logger.error(f"Error fetching itineraries: {e}", exc_info=True)
        return Response({"error": "Internal server error"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsUser])
def view_itinerary(request):
    """
    View full itinerary details by ID (only for current user).
    """
    try:
        user_id = request.auth.get("user_id")
        itinerary_id = request.data.get("itinerary_id")
        if not itinerary_id:
            return Response({"error": "Missing itinerary_id"}, status=status.HTTP_400_BAD_REQUEST)

        itinerary = UserItinerary.objects.get(id=itinerary_id, user_id=user_id)
        return Response({"status": "ok", "itinerary": itinerary.itinerary_data}, status=status.HTTP_200_OK)
    except UserItinerary.DoesNotExist:
        return Response({"error": "Itinerary not found"}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        logger.error(f"Error viewing itinerary: {e}", exc_info=True)
        return Response({"error": "Internal server error"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsUser])
def check_itinerary_updates(request):
    """
    Check for weather updates in a saved itinerary (only if trip hasn't started yet).
    Suggest replacements or alerts if dangerous weather.
    """
    try:
        user_id = request.auth.get("user_id")
        itinerary_id = request.data.get("itinerary_id")

        if not itinerary_id:
            return Response({"error": "Missing itinerary_id"}, status=status.HTTP_400_BAD_REQUEST)

        itinerary = UserItinerary.objects.get(id=itinerary_id, user_id=user_id)
        itinerary_data = itinerary.itinerary_data or {}
        summary = itinerary_data.get("summary", {})
        start_date_str = summary.get("start_date")

        if not start_date_str:
            return Response({"error": "Start date missing"}, status=status.HTTP_400_BAD_REQUEST)

        start_date = datetime.strptime(start_date_str, "%Y-%m-%d").date()
        today = datetime.now().date()

        if start_date <= today:
            return Response({"status": "ok", "message": "Trip already started or completed"}, status=status.HTTP_200_OK)

        destination = summary.get("destination")
        day_wise = itinerary_data.get("day_wise_itinerary", {})
        hazardous_count = 0
        warnings = []
        updates = {}

        for day, activities in day_wise.items():
            updated_day = []
            day_date = start_date + timedelta(days=int(day.split(" ")[1]) - 1)
            for act in activities:
                loc = act.get("location") or itinerary_data.get("hotel_details", {}).get("location", {})
                if not loc or not isinstance(loc, dict) or "lat" not in loc:
                    updated_day.append(act)
                    continue

                weather_cache_key = f"weather_check_{round(loc.get('lat', 0),4)}_{round(loc.get('lng', 0),4)}_{day_date}"
                w = get_cached_or_fetch(weather_cache_key, get_weather, loc, day_date)
                hazardous, reason = weather_is_hazardous(w)

                if hazardous:
                    hazardous_count += 1
                    warnings.append({
                        "day": day,
                        "activity": act.get("activity"),
                        "reason": reason,
                        "date": day_date.strftime("%d-%m-%Y")
                    })
                    alt = find_safe_alternative(loc, itinerary_data.get("alternatives", {}).get("attractions", []), day_date)
                    if alt:
                        act["note"] = f"⚠️ Replaced due to weather: {reason}"
                        act["suggested_alternative"] = alt.get("name")
                    else:
                        act["note"] = f"⚠️ Hazardous weather ({reason}) - Consider rescheduling"
                act["checked_weather"] = w
                updated_day.append(act)
            updates[day] = updated_day

        change_dates = hazardous_count > (len(day_wise) // 2)
        result = {
            "status": "ok",
            "itinerary_id": itinerary_id,
            "updated_itinerary": updates,
            "hazardous_activities": hazardous_count,
            "warnings": warnings,
            "change_dates_recommended": change_dates
        }

        return Response(result, status=status.HTTP_200_OK)
    except UserItinerary.DoesNotExist:
        return Response({"error": "Itinerary not found"}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        logger.error(f"Error checking itinerary updates: {e}", exc_info=True)
        return Response({"error": "Internal server error"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsUser])
def export_itinerary_pdf(request):
    """
    Export a saved itinerary to PDF.
    Body: { "itinerary_id": "<id>" }
    """
    try:
        user_id = request.auth.get("user_id")
        itinerary_id = request.data.get("itinerary_id")

        if not itinerary_id:
            return Response({"error": "Missing itinerary_id"}, status=status.HTTP_400_BAD_REQUEST)

        itinerary = UserItinerary.objects.get(id=itinerary_id, user_id=user_id)
        itinerary_data = itinerary.itinerary_data or {}
        summary = itinerary_data.get("summary", {})

        # Format dates to dd-mm-yyyy
        if summary.get("start_date"):
            summary["start_date"] = datetime.strptime(summary["start_date"], "%Y-%m-%d").strftime("%d-%m-%Y")
        if summary.get("end_date"):
            summary["end_date"] = datetime.strptime(summary["end_date"], "%Y-%m-%d").strftime("%d-%m-%Y")

        pdf_buffer = generate_itinerary_pdf(itinerary_data)
        return FileResponse(pdf_buffer, as_attachment=True, filename=f"TripWise_Itinerary_{summary.get('destination', '')}.pdf")

    except UserItinerary.DoesNotExist:
        return Response({"error": "Itinerary not found"}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        logger.error(f"Error exporting itinerary PDF: {e}", exc_info=True)
        return Response({"error": "Failed to generate PDF"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
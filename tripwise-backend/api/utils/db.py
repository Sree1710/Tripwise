import os
import requests
import json
import logging
from django.conf import settings
from api.models import PointOfInterest

logger = logging.getLogger(__name__)

def get_hidden_spots(destination, interests):
    """
    Fetch hidden/unpopular spots for a destination filtered by user interests.
    Uses mock data if MOCK_API=True in settings.py.
    """
    if getattr(settings, "MOCK_API", False):
        return [
            {
                "name": "Secret Forest Trail",
                "location": {"lat": 10.1, "lng": 77.3},
                "avg_time": 2,
                "estimated_cost": 150,
                "type": "nature"
            },
            {
                "name": "Hidden Waterfall Cave",
                "location": {"lat": 10.12, "lng": 77.35},
                "avg_time": 1.5,
                "estimated_cost": 100,
                "type": "adventure"
            }
        ]
    
    try:
        all_spots = PointOfInterest.objects(destination=destination)
        hidden_spots = []

        # normalize interests to lowercase set for comparison
        interests_lower = set([str(i).lower() for i in (interests or [])])

        for spot in all_spots:
            tags = [(str(t).lower()) for t in (getattr(spot, "tags", []) or [])]

            # Enhanced criteria for "hidden" spots
            is_hidden = any(t in {"hidden", "secret", "offbeat"} for t in tags)

            # If user provided interests, require a tag match; otherwise include hidden spots
            matches_interest = (not interests_lower) or any(t in interests_lower for t in tags)

            if is_hidden and matches_interest:
                # normalize location which may be dict/string/None
                loc = getattr(spot, "location", None)
                lat = lng = None
                if isinstance(loc, dict):
                    lat = loc.get("lat")
                    lng = loc.get("lng")
                elif isinstance(loc, str):
                    try:
                        parsed = json.loads(loc)
                        if isinstance(parsed, dict):
                            lat = parsed.get("lat")
                            lng = parsed.get("lng")
                    except Exception:
                        # try comma separated "lat,lng"
                        try:
                            parts = [p.strip() for p in loc.split(",")]
                            if len(parts) >= 2:
                                lat = float(parts[0])
                                lng = float(parts[1])
                        except Exception:
                            lat = lng = None

                try:
                    lat = float(lat) if lat is not None else 0.0
                except (TypeError, ValueError):
                    lat = 0.0
                try:
                    lng = float(lng) if lng is not None else 0.0
                except (TypeError, ValueError):
                    lng = 0.0

                hidden_spots.append({
                    "name": getattr(spot, "name", "Unknown"),
                    "location": {"lat": lat, "lng": lng},
                    "avg_time": getattr(spot, "avg_time", 1),
                    "estimated_cost": getattr(spot, "estimated_cost", 0),
                    "type": tags[0] if tags else "general",
                    "description": getattr(spot, 'description', ''),
                    "rating": getattr(spot, 'rating', 0),
                    "is_hidden": True
                })

        return hidden_spots[:10]
        
    except Exception as e:
        logger.exception("Database error fetching hidden spots: %s", e)
        return []

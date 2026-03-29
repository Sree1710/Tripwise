from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.viewsets import ViewSet
from django.conf import settings
from django.contrib.auth.models import User
from api.models import (
    Destination, EmergencyInfo, MetadataTag,
    UserProfile, Complaint, UserItinerary, DestinationSuggestion, PointOfInterest, TripReview, Location
)
from rest_framework.decorators import authentication_classes, permission_classes
from api.auth import JWTAuthentication
from api.permissions import IsAdmin, IsUser, IsAdminOrUser
from collections import Counter
from datetime import datetime, timedelta
from mongoengine import ValidationError as MongoValidationError
import traceback
import logging
import json

logger = logging.getLogger(__name__)


# Destination approval and deletion
@authentication_classes([JWTAuthentication])
@permission_classes([IsAdmin])
class DestinationAdminView(ViewSet):
    def _parse_location(self, loc):
        """
        Accepts possible forms of `loc`:
         - JSON string: '{"lat":10,"lng":20}'
         - CSV string: '10,20'
         - dict: {"lat":..,"lng":..}
         - Embedded Location object (has .lat/.lng)
         - None
        Returns (lat, lng) as floats if possible, else (None, None).
        """
        if loc is None:
            return None, None

        # If already a dict-like
        if isinstance(loc, dict):
            try:
                lat = float(loc.get("lat")) if loc.get("lat") not in (None, "") else None
                lng = float(loc.get("lng")) if loc.get("lng") not in (None, "") else None
                return (lat, lng)
            except Exception:
                return (None, None)

        # If object with attributes (possible EmbeddedDocument)
        # Use duck-typing to support Location embedded doc
        if not isinstance(loc, str):
            try:
                lat_attr = getattr(loc, "lat", None)
                lng_attr = getattr(loc, "lng", None)
                if lat_attr is not None or lng_attr is not None:
                    return (float(lat_attr), float(lng_attr))
            except Exception:
                # fallthrough to string coercion attempt
                try:
                    loc_str = str(loc)
                except Exception:
                    return (None, None)
        else:
            loc_str = loc

        # loc_str is a string now: try JSON parse first
        try:
            parsed = json.loads(loc_str)
            if isinstance(parsed, dict):
                lat = parsed.get("lat")
                lng = parsed.get("lng")
                if lat in (None, "") or lng in (None, ""):
                    return (None, None)
                return (float(lat), float(lng))
        except Exception:
            pass

        # try comma-separated
        try:
            parts = [p.strip() for p in loc_str.split(",")]
            if len(parts) >= 2:
                lat = float(parts[0])
                lng = float(parts[1])
                return (lat, lng)
        except Exception:
            pass

        return (None, None)

    def list(self, request):
        """
        Return only suggestions that are NOT approved.
        This excludes suggestions where approved == True.
        Also supports older docs where 'approved' field may not exist.
        """
        # Query for approved == False OR approved does not exist
        try:
            suggestions = DestinationSuggestion.objects(__raw__={
                "$or": [
                    {"approved": False},
                    {"approved": {"$exists": False}}
                ]
            })
        except Exception:
            # fallback if driver doesn't support __raw__ in this environment
            suggestions = DestinationSuggestion.objects()

        data = []
        for dest in suggestions:
            # Skip those that are explicitly approved (safety in case __raw__ failed)
            if getattr(dest, "approved", False):
                continue

            lat, lng = self._parse_location(dest.location)
            location_obj = None
            if lat is not None and lng is not None:
                location_obj = {"lat": lat, "lng": lng}

            data.append({
                "id": str(dest.id),
                "user_id": dest.user_id,
                "name": dest.name,
                "destination": dest.destination,
                "avg_time": dest.avg_time,
                "estimated_cost": dest.estimated_cost,
                "tags": dest.tags,
                "type": dest.type,
                "location": location_obj,
                "approved": getattr(dest, "approved", False)
            })
        return Response(data, status=status.HTTP_200_OK)

    def update(self, request, pk=None):
        """
        Toggle/set approved flag. When changing from not-approved -> approved,
        create a PointOfInterest entry (idempotent).
        """
        try:
            destination = DestinationSuggestion.objects.get(id=pk)
        except DestinationSuggestion.DoesNotExist:
            return Response({"message": "Destination not found"}, status=status.HTTP_404_NOT_FOUND)

        approved_status = request.data.get("approved")
        if approved_status is None:
            return Response({"error": "approved field is required"}, status=status.HTTP_400_BAD_REQUEST)

        approved_bool = bool(approved_status)

        # If already approved and request sets approved True — nothing to do
        if getattr(destination, "approved", False) and approved_bool:
            return Response({"message": "Destination already approved"}, status=status.HTTP_200_OK)

        # Set the approved flag and save
        destination.approved = approved_bool
        try:
            destination.save()
        except Exception as e:
            logger.exception("Failed to save DestinationSuggestion %s approved flag: %s", str(pk), str(e))
            return Response({"error": "Failed to update suggestion approval"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # If being approved now, create a POI (idempotent)
        if approved_bool:
            try:
                lat, lng = self._parse_location(destination.location)

                # fallback if parsing failed
                if lat is None or lng is None:
                    logger.warning("DestinationSuggestion %s had invalid location; falling back to 0.0,0.0", str(destination.id))
                    lat, lng = 0.0, 0.0

                # Prepare storage format for PointOfInterest (CSV string "lat,lng")
                poi_location = f"{lat},{lng}"

                # Deduplicate: check existing POI with same name + destination + location
                existing = PointOfInterest.objects(
                    name=destination.name,
                    destination=destination.destination,
                    location=poi_location
                ).first()

                if existing:
                    logger.info("POI already exists for DestinationSuggestion %s -> POI id %s", str(destination.id), str(existing.id))
                    return Response({"message": "Destination approved (POI already exists)"}, status=status.HTTP_200_OK)

                poi = PointOfInterest(
                    name=destination.name,
                    destination=destination.destination,
                    type=destination.type or "sightseeing",
                    location=poi_location,
                    avg_time=destination.avg_time,
                    estimated_cost=destination.estimated_cost,
                    tags=destination.tags,
                    hidden=False
                )
                poi.save()
                logger.info("Created PointOfInterest %s from DestinationSuggestion %s", str(poi.id), str(destination.id))
            except Exception as e:
                # keep suggestion approved but surface an error (logs included)
                tb = traceback.format_exc()
                logger.exception("Failed to create PointOfInterest from DestinationSuggestion %s: %s\n%s", str(destination.id), str(e), tb)
                # you said deletion is an option for bad suggestions; return 200 but notify about POI failure
                return Response({"message": "Destination approved but failed to create PointOfInterest", "details": str(e)}, status=status.HTTP_200_OK)

        return Response({"message": "Destination status updated"}, status=status.HTTP_200_OK)

    def destroy(self, request, pk=None):
        try:
            destination = DestinationSuggestion.objects.get(id=pk)
            destination.delete()
            return Response({"message": "Destination deleted"}, status=status.HTTP_200_OK)
        except DestinationSuggestion.DoesNotExist:
            return Response({"message": "Destination not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.exception("Error deleting DestinationSuggestion %s: %s", str(pk), str(e))
            return Response({"error": "An unexpected error occurred"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)




# Emergency info management
# @authentication_classes([JWTAuthentication])
# @permission_classes([IsAdmin])
# class EmergencyInfoView(ViewSet):
#     def list(self, request):
#         infos = EmergencyInfo.objects.all()
#         data = [{"id": str(i.id), "location": i.location, "hospital": i.hospital, "police": i.police, "helpline": i.helpline} for i in infos]
#         return Response(data)

#     def create(self, request):
#         info = EmergencyInfo(**request.data)
#         info.save()
#         return Response({"message": "Emergency info added"}, status=201)


# Metadata tags (cultural, accessibility)
# @authentication_classes([JWTAuthentication])
# @permission_classes([IsAdmin])
# class MetadataTagView(ViewSet):
#     def list(self, request):
#         tags = MetadataTag.objects.all()
#         data = [{"id": str(t.id), "poi_id": t.poi_id, "tag": t.tag} for t in tags]
#         return Response(data)

#     def create(self, request):
#         tag = MetadataTag(**request.data)
#         tag.save()
#         return Response({"message": "Metadata tag created"}, status=201)


# View all users (only for admin)
@authentication_classes([JWTAuthentication])
@permission_classes([IsAdmin])
class AdminUserView(APIView):
    def get(self, request):
        users = UserProfile.objects.all()
        data = []

        for u in users:
            # Build image URL if available
            image_url = None
            if u.profile_image_id:
                image_url = request.build_absolute_uri(
                    f"/api/user/{u.id}/profile-picture/"
                )

            data.append({
                "id": str(u.id),
                "user_id": u.user_id,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "dob": u.dob,
                "gender": u.gender,
                "contact_number": u.contact_number,
                "email": u.email,
                "location": u.location,
                "is_approved": u.is_approved,
                "profile_image": image_url,   # add image URL here
            })

        return Response(data)




# View/respond to user complaints
@authentication_classes([JWTAuthentication])
@permission_classes([IsAdmin])  
class AdminComplaintView(APIView):
    def get(self, request):
        # Fetch all complaints (newest first)
        complaints = Complaint.objects.all().order_by('-id')

        # Collect all unique user_ids to lookup names in a single query
        user_ids = list({c.user_id for c in complaints if c.user_id})
        profiles = UserProfile.objects(user_id__in=user_ids)

        # Map user_id → full name/email
        user_map = {}
        for p in profiles:
            full_name = f"{(p.first_name or '').strip()} {(p.last_name or '').strip()}".strip()
            user_map[p.user_id] = (
                full_name if full_name else (p.email or "Unknown User")
            )

        # Build response data
        data = []
        for c in complaints:
            data.append({
                "id": str(c.id),
                "user_id": c.user_id,
                "user_name": user_map.get(c.user_id, "Unknown User"),
                "subject": c.subject,
                "message": c.message,
                "reply": c.reply if getattr(c, "reply", None) else "",
                "created_at": (
                    c.created_at.isoformat() if getattr(c, "created_at", None) else None
                ),
                "updated_at": (
                    c.updated_at.isoformat() if getattr(c, "updated_at", None) else None
                ),
                "has_reply": bool(c.reply),
            })

        return Response(data, status=status.HTTP_200_OK)

    def post(self, request):
        """
        Expected JSON body:
        {
            "complaint_id": "<string id>",
            "reply": "The admin reply text"
        }
        """
        complaint_id = request.data.get("complaint_id")
        reply_text = request.data.get("reply", "")

        if not complaint_id:
            return Response({"message": "complaint_id is required"},
                            status=status.HTTP_400_BAD_REQUEST)
        if reply_text is None or str(reply_text).strip() == "":
            return Response({"message": "reply text is required"},
                            status=status.HTTP_400_BAD_REQUEST)

        # Find the complaint by ID
        try:
            complaint = Complaint.objects(id=complaint_id).first()
        except Exception as e:
            return Response({
                "message": "Invalid complaint_id or query error",
                "details": str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

        if not complaint:
            return Response({"message": "Complaint not found"},
                            status=status.HTTP_404_NOT_FOUND)

        # Save reply (your model auto-updates updated_at)
        complaint.reply = str(reply_text).strip()
        try:
            complaint.save()
        except Exception as e:
            return Response({
                "message": "Failed to save reply",
                "details": str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            "message": "Reply sent to user",
            "complaint_id": str(complaint.id)
        }, status=status.HTTP_200_OK)



#View User Trip Reviews
@authentication_classes([JWTAuthentication])
@permission_classes([IsAdmin])
class AdminTripReviewsView(APIView):
    """
    GET /api/admin/reviews/
    Returns all user trip reviews with user details.
    """

    def get(self, request):
        try:
            reviews = TripReview.objects.all().order_by("-created_at")

            # Collect all user_ids in one go for batch lookup
            user_ids = list({r.user_id for r in reviews if r.user_id})
            profiles = UserProfile.objects(user_id__in=user_ids)

            # Map user_id → full name or email
            user_map = {}
            for p in profiles:
                full_name = f"{(p.first_name or '').strip()} {(p.last_name or '').strip()}".strip()
                user_map[p.user_id] = (
                    full_name if full_name else (p.email or "Unknown User")
                )

            data = []
            for r in reviews:
                data.append({
                    "id": str(r.id),
                    "user_id": r.user_id,
                    "user_name": user_map.get(r.user_id, "Unknown User"),
                    "trip_id": r.trip_id,
                    "rating": float(r.rating) if r.rating is not None else None,
                    "review": r.review or "",
                    "origin": r.origin or "",
                    "destination": r.destination or "",
                    "start_date": r.start_date.isoformat() if getattr(r, "start_date", None) else None,
                    "end_date": r.end_date.isoformat() if getattr(r, "end_date", None) else None,
                    "created_at": r.created_at.isoformat() if getattr(r, "created_at", None) else None,
                })

            return Response({"count": len(data), "reviews": data}, status=status.HTTP_200_OK)

        except Exception as e:
            return Response(
                {"message": "Failed to fetch trip reviews", "details": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )







#Admin analytics
@authentication_classes([JWTAuthentication])
@permission_classes([IsAdmin])
class AdminAnalyticsView(APIView):
    def get(self, request):
        # Total users
        user_count = User.objects.count()

        # Total trips
        trip_count = UserItinerary.objects.count()

        # Top destinations
        destinations = [
            t.itinerary_data.get("summary", {}).get("destination", "Unknown")
            for t in UserItinerary.objects
            if t.itinerary_data.get("summary", {}).get("destination", None)
        ]
        dest_counter = Counter(destinations)
        top_destinations = sorted(
            [{"destination": dest, "trips": count} for dest, count in dest_counter.items()],
            key=lambda x: x["trips"],
            reverse=True
        )[:5]

        # Trips in last 30 days
        one_month_ago = datetime.now().date() - timedelta(days=30)
        recent_trips = [
            t for t in UserItinerary.objects
            if datetime.strptime(t.itinerary_data.get("summary", {}).get("start_date", "1900-01-01"), "%Y-%m-%d").date() >= one_month_ago
        ]

        # Top users by number of trips
        user_trips_counter = Counter([t.user_id for t in UserItinerary.objects])
        top_users_by_trips = sorted(
            [{"user_id": uid, "no_of_trips": count} for uid, count in user_trips_counter.items()],
            key=lambda x: x["no_of_trips"],
            reverse=True
        )[:5]

        return Response({
            "total_users": user_count,
            "total_trips": trip_count,
            "top_destinations": top_destinations,
            "trips_last_30_days": len(recent_trips),
            "top_users_by_trips": top_users_by_trips
        })



# Hidden/Unpopular Spots Management
@authentication_classes([JWTAuthentication])
@permission_classes([IsAdmin])
class HiddenSpotsAdminView(ViewSet):

    def _is_hidden(self, spot):
        """Determine if a spot should be considered hidden."""
        tags = [t.lower() for t in (spot.tags or [])]
        name = (spot.name or "").lower()
        return ("hidden" in tags) or ("offbeat" in tags) or ("secret" in name)

    def _parse_location_string(self, loc_str):
        """
        Parse the stored location string and return (lat, lng) as floats or (0.0, 0.0) on failure.
        Accepts JSON string like '{"lat":10.18,"lng":73.1}' or 'lat,lng'.
        """
        if loc_str is None:
            return 0.0, 0.0

        # Already a dict-like (unlikely since model is StringField, but handle just in case)
        if isinstance(loc_str, dict):
            try:
                return float(loc_str.get("lat", 0.0)), float(loc_str.get("lng", 0.0))
            except Exception:
                return 0.0, 0.0

        # If it's not a str, try to coerce to str
        if not isinstance(loc_str, str):
            try:
                loc_str = str(loc_str)
            except Exception:
                return 0.0, 0.0

        # Try JSON parse
        try:
            parsed = json.loads(loc_str)
            if isinstance(parsed, dict) and ("lat" in parsed or "lng" in parsed):
                lat = float(parsed.get("lat", 0.0))
                lng = float(parsed.get("lng", 0.0))
                return lat, lng
        except Exception:
            pass

        # Try comma-separated "lat,lng"
        try:
            parts = [p.strip() for p in loc_str.split(",")]
            if len(parts) >= 2:
                lat = float(parts[0])
                lng = float(parts[1])
                return lat, lng
        except Exception:
            pass

        return 0.0, 0.0

    def _normalize_incoming_location(self, loc):
        """
        Accept incoming `loc` as dict or string.
        Return a JSON-string representation to store in the StringField.
        On invalid input, raise ValueError with message.
        """
        # If a dict/object with lat/lng
        if isinstance(loc, dict):
            lat = loc.get("lat")
            lng = loc.get("lng")
            if lat in (None, "") or lng in (None, ""):
                raise ValueError("location must include lat and lng")
            try:
                lat = float(lat)
                lng = float(lng)
            except (ValueError, TypeError):
                raise ValueError("location lat and lng must be numbers")
        elif isinstance(loc, str):
            # try parse JSON string
            try:
                parsed = json.loads(loc)
                if isinstance(parsed, dict) and ("lat" in parsed or "lng" in parsed):
                    lat = parsed.get("lat")
                    lng = parsed.get("lng")
                    if lat in (None, "") or lng in (None, ""):
                        raise ValueError("location must include lat and lng")
                    lat = float(lat)
                    lng = float(lng)
                else:
                    # try comma-separated
                    parts = [p.strip() for p in loc.split(",")]
                    if len(parts) >= 2:
                        lat = float(parts[0])
                        lng = float(parts[1])
                    else:
                        raise ValueError("location string format invalid")
            except ValueError:
                raise
            except Exception:
                # fallback comma-separated parse
                try:
                    parts = [p.strip() for p in loc.split(",")]
                    if len(parts) >= 2:
                        lat = float(parts[0])
                        lng = float(parts[1])
                    else:
                        raise ValueError("location string format invalid")
                except Exception:
                    raise ValueError("location string format invalid")
        else:
            raise ValueError("location must be an object or string")

        # range checks
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValueError("location lat/lng out of range")

        # store as JSON string for clarity and consistency
        return json.dumps({"lat": lat, "lng": lng})

    def list(self, request):
        all_spots = PointOfInterest.objects.all()
        hidden_spots = [spot for spot in all_spots if self._is_hidden(spot)]

        data = []
        for spot in hidden_spots:
            lat, lng = self._parse_location_string(spot.location)
            data.append({
                "id": str(spot.id),
                "name": spot.name,
                "destination": spot.destination,
                "type": spot.type,
                "location": {"lat": lat, "lng": lng},
                "avg_time": float(spot.avg_time) if spot.avg_time is not None else 0.0,
                "estimated_cost": float(spot.estimated_cost) if spot.estimated_cost is not None else 0.0,
                "tags": spot.tags or [],
                "hidden": True
            })
        return Response(data)

    def retrieve(self, request, pk=None):
        try:
            spot = PointOfInterest.objects.get(id=pk)
            if not self._is_hidden(spot):
                return Response({"message": "Hidden spot not found"}, status=status.HTTP_404_NOT_FOUND)

            lat, lng = self._parse_location_string(spot.location)
            data = {
                "id": str(spot.id),
                "name": spot.name,
                "destination": spot.destination,
                "type": spot.type,
                "location": {"lat": lat, "lng": lng},
                "avg_time": float(spot.avg_time) if spot.avg_time is not None else 0.0,
                "estimated_cost": float(spot.estimated_cost) if spot.estimated_cost is not None else 0.0,
                "tags": spot.tags or [],
                "hidden": True
            }
            return Response(data)
        except PointOfInterest.DoesNotExist:
            return Response({"message": "Hidden spot not found"}, status=status.HTTP_404_NOT_FOUND)

    def update(self, request, pk=None):
        try:
            spot = PointOfInterest.objects.get(id=pk)
        except PointOfInterest.DoesNotExist:
            return Response({"message": "Hidden spot not found"}, status=status.HTTP_404_NOT_FOUND)

        data = request.data

        try:
            # NAME
            if "name" in data and data["name"] not in (None, ""):
                spot.name = str(data["name"])

            # DESTINATION
            if "destination" in data and data["destination"] not in (None, ""):
                spot.destination = str(data["destination"])

            # TYPE
            if "type" in data and data["type"] not in (None, ""):
                spot.type = str(data["type"])

            # LOCATION (accept object or JSON/string), but save as JSON string
            if "location" in data and data["location"] not in (None, ""):
                try:
                    loc_string = self._normalize_incoming_location(data["location"])
                    spot.location = loc_string
                except ValueError as ve:
                    return Response({"error": str(ve)}, status=status.HTTP_400_BAD_REQUEST)

            # AVG TIME
            if "avg_time" in data and data["avg_time"] not in (None, ""):
                try:
                    spot.avg_time = float(data["avg_time"])
                except (ValueError, TypeError):
                    return Response({"error": "avg_time must be a number"}, status=status.HTTP_400_BAD_REQUEST)

            # ESTIMATED COST
            if "estimated_cost" in data and data["estimated_cost"] not in (None, ""):
                try:
                    spot.estimated_cost = float(data["estimated_cost"])
                except (ValueError, TypeError):
                    return Response({"error": "estimated_cost must be a number"}, status=status.HTTP_400_BAD_REQUEST)

            # TAGS
            if "tags" in data and data["tags"] not in (None, ""):
                tags_val = data["tags"]
                if isinstance(tags_val, list):
                    spot.tags = [str(t).strip() for t in tags_val if str(t).strip()]
                elif isinstance(tags_val, str):
                    spot.tags = [t.strip() for t in tags_val.split(",") if t.strip()]
                else:
                    return Response({"error": "tags must be a list or comma-separated string"}, status=status.HTTP_400_BAD_REQUEST)

            # Save with explicit validation error handling
            try:
                spot.save()  # may raise MongoValidationError or other exceptions
            except MongoValidationError as mv:
                return Response({"error": "Validation error saving spot", "details": str(mv)}, status=status.HTTP_400_BAD_REQUEST)

            return Response({"message": "Hidden spot updated"}, status=status.HTTP_200_OK)

        except Exception as e:
            tb = traceback.format_exc()
            logger.error("Error updating HiddenSpot %s: %s\n%s", pk, str(e), tb)
            from django.conf import settings
            if getattr(settings, "DEBUG", False):
                return Response({"error": "Unexpected error", "exception": str(e), "trace": tb}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            else:
                return Response({"error": "An unexpected error occurred"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, pk=None):
        """Delete a hidden spot"""
        try:
            spot = PointOfInterest.objects.get(id=pk)
            if not self._is_hidden(spot):
                return Response({"message": "Hidden spot not found"}, status=status.HTTP_404_NOT_FOUND)

            spot.delete()
            return Response({"message": "Hidden spot deleted successfully"}, status=status.HTTP_200_OK)
        except PointOfInterest.DoesNotExist:
            return Response({"message": "Hidden spot not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.exception("Error deleting PointOfInterest %s: %s", pk, e)
            return Response({"error": "An unexpected error occurred"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)




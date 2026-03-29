import React, { useState, useMemo } from "react";
import styled, { css } from "styled-components";
import UserLayout from "./UserLayout";

const blue = "#2563eb";
const blueDark = "#19317d";
const gray = "#6b7280";
const slate = "#0f172a";
const surface = "#f8fafc";
const border = "#e5e7eb";

// ---------- Shell & form ----------
const FormWrapper = styled.div`
  background: #fff;
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
  max-width: 1100px;
  width: 100%;
  margin: 40px auto;
`;

const Title = styled.h2`
  font-size: 26px;
  font-weight: 800;
  margin-bottom: 22px;
  color: ${blueDark};
  text-align: center;
`;

const Form = styled.form`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 18px;
  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const FullWidth = styled.div`
  grid-column: span 2;
`;

const Label = styled.label`
  font-weight: 600;
  color: ${slate};
  font-size: 14px;
  display: block;
  margin-bottom: 6px;
`;

const baseField = css`
  width: 100%;
  padding: 14px 12px;
  border: 1px solid ${border};
  border-radius: 10px;
  outline: none;
  font-size: 15px;
  background: #fff;
  color: ${slate};
  transition: border-color .2s, box-shadow .2s;
  &:focus {
    border-color: ${blue};
    box-shadow: 0 0 0 3px rgba(37,99,235,0.15);
  }
`;

const Input = styled.input`${baseField}`;
const Select = styled.select`${baseField}`;

const Hint = styled.div`
  color: ${gray};
  font-size: 12px;
  margin-top: 6px;
`;

const Button = styled.button`
  background: ${blue};
  color: #fff;
  padding: 16px;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: .2s;
  width: 100%;
  letter-spacing: .2px;
  &:hover { background: ${blueDark}; }
  &:disabled { opacity: 0.65; cursor: not-allowed; }
`;

const Message = styled.div`
  margin-top: 18px;
  font-size: 15px;
  font-weight: 600;
  text-align: center;
  padding: 12px 14px;
  border-radius: 10px;
  background: ${(p) => (p.error ? "#fee2e2" : "#ecfdf5")};
  color: ${(p) => (p.error ? "#dc2626" : "#059669")};
  border: 1px solid ${(p) => (p.error ? "#fecaca" : "#bbf7d0")};
`;

// Slightly different look for warning banner (yellow)
const WarningBanner = styled.div`
  margin-top: 18px;
  font-size: 15px;
  font-weight: 700;
  text-align: left;
  padding: 12px 14px;
  border-radius: 10px;
  background: #fff7ed;
  color: #92400e;
  border: 1px solid #fde68a;
`;

// ---------- Results ----------
const ResultsWrapper = styled.div`
  margin-top: 22px;
`;

const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const StatCard = styled.div`
  background: ${surface};
  border: 1px solid ${border};
  border-radius: 12px;
  padding: 14px;
`;

const StatLabel = styled.div`
  font-size: 12px;
  color: ${gray};
  margin-bottom: 6px;
`;

const StatValue = styled.div`
  font-size: 18px;
  font-weight: 800;
  color: ${slate};
`;

const DayCard = styled.div`
  background: #ffffff;
  border: 1px solid ${border};
  border-radius: 14px;
  margin-bottom: 14px;
  overflow: hidden;
`;

const DayHeader = styled.button`
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f3f6ff;
  border: none;
  border-bottom: 1px solid ${border};
  padding: 14px 16px;
  cursor: pointer;
`;

const DayTitle = styled.div`
  font-weight: 800;
  color: ${blueDark};
`;

const DayMeta = styled.div`
  font-size: 12px;
  color: ${gray};
`;

const DayBody = styled.div`
  padding: 12px 16px 16px 16px;
`;

const Timeline = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
`;

const TimelineItem = styled.li`
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px dashed ${border};
  &:last-child { border-bottom: none; }
`;

const TimeCol = styled.div`
  font-weight: 800;
  color: ${blueDark};
`;

const ActivityCard = styled.div`
  background: #f9fafb;
  border: 1px solid #edf2f7;
  border-radius: 12px;
  padding: 12px 12px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: start;
  gap: 8px;
`;

const ActivityTitle = styled.div`
  font-weight: 700;
  color: ${slate};
`;

const ActivityMeta = styled.div`
  font-size: 12px;
  color: ${gray};
  margin-top: 6px;
  line-height: 1.5;
`;

const ChipRow = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 8px;
`;

const Chip = styled.span`
  background: ${(p) => p.bg || "#eef2ff"};
  color: ${(p) => p.color || blueDark};
  border: 1px solid ${(p) => p.border || "#e0e7ff"};
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
`;

const SectionTitle = styled.h3`
  font-size: 16px;
  font-weight: 800;
  color: ${blueDark};
  margin: 18px 0 10px 0;
`;

const Card = styled.div`
  background: #ffffff;
  border: 1px solid ${border};
  border-radius: 12px;
  padding: 14px;
`;

const TwoCol = styled.div`
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 16px;
  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
`;

const BadgeRow = styled.div`
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 8px;
`;

const Badge = styled.span`
  background: #eef2ff;
  color: ${blueDark};
  font-weight: 700;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  border: 1px solid #e0e7ff;
  user-select: none;
`;

// ---------- Weather highlight ----------
const WeatherWrap = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin-bottom: 16px;
`;

const WeatherCard = styled.div`
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border-radius: 16px;
  border: 1px solid ${border};
  background: linear-gradient(160deg, #eef2ff 0%, #fff 100%);
`;

const WeatherTitle = styled.div`
  color: ${slate};
  font-weight: 800;
  font-size: 14px;
  margin-bottom: 6px;
`;

const WeatherMain = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
`;

const Temp = styled.div`
  font-size: 36px;
  font-weight: 900;
  color: ${blueDark};
`;

const Condition = styled.div`
  font-size: 14px;
  font-weight: 700;
  color: ${gray};
`;

const WeatherMeta = styled.div`
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 10px;
`;

const WeatherChip = styled(Chip)`
  ${(p) =>
    p.variant === "info" &&
    css`
      background: #ecfeff;
      border-color: #a5f3fc;
      color: #0e7490;
    `}
  ${(p) =>
    p.variant === "warn" &&
    css`
      background: #fef3c7;
      border-color: #fde68a;
      color: #92400e;
    `}
  ${(p) =>
    p.variant === "ok" &&
    css`
      background: #dcfce7;
      border-color: #bbf7d0;
      color: #065f46;
    `}
`;

const WeatherIcon = styled.img`
  width: 64px;
  height: 64px;
`;

const ForecastRow = styled.div`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  @media (max-width: 900px) {
    grid-template-columns: repeat(3, 1fr);
  }
`;

const ForecastItem = styled.div`
  background: #f8fafc;
  border: 1px solid ${border};
  border-radius: 12px;
  padding: 10px;
  text-align: center;
`;

const ForecastLabel = styled.div`
  font-size: 12px;
  color: ${gray};
  margin-bottom: 6px;
`;

const ForecastTemp = styled.div`
  font-size: 16px;
  font-weight: 800;
  color: ${slate};
`;

// ---------- Icons ----------
const iconForType = (type) => {
  switch (type) {
    case "travel":
      return "🚌";
    case "hotel":
      return "🏨";
    case "restaurant":
      return "🍽️";
    case "arrival":
      return "🏁";
    default:
      return "📍";
  }
};

// ---------- Helper: distance calculation ----------
const haversineKm = (lat1, lon1, lat2, lon2) => {
  if (
    lat1 == null ||
    lon1 == null ||
    lat2 == null ||
    lon2 == null ||
    Number.isNaN(lat1) ||
    Number.isNaN(lon1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lon2)
  )
    return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const formatDistance = (km) => {
  if (km == null) return "N/A";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${Math.round(km * 10) / 10} km`;
};

const EmergencyItem = ({hotelLoc, item, type}) => {
  const lat = item?.location?.lat;
  const lng = item?.location?.lng;
  const distKm = hotelLoc && lat != null && lng != null ? haversineKm(hotelLoc.lat, hotelLoc.lng, lat, lng) : null;
  const phone = item?.tags?.phone || item?.tags?.contact || null;

  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <div style={{ fontWeight: 800 }}>{item.name || "Unnamed"}</div>
        <div style={{ fontSize: 12, color: gray }}>{formatDistance(distKm)}</div>
      </div>
      <div style={{ marginTop: 6, color: gray, fontSize: 13 }}>
        {item.tags && item.tags.address && <div>{item.tags.address}</div>}
        {item.tags && item.tags.operator && <div>Operator: {item.tags.operator}</div>}
        {/* {phone && (
          <div style={{ marginTop: 6 }}>
            <a href={`tel:${phone}`} style={{ color: blueDark, fontWeight: 800, textDecoration: "none" }}>
              📞 Call
            </a>
            <span style={{ marginLeft: 10, color: gray }}>({phone})</span>
          </div>
        )} */}
        {!phone && item.tags && (
          <div style={{ marginTop: 6 }}>
            {Object.keys(item.tags)
              .slice(0, 3)
              .map((k) => (
                <Chip key={k} style={{ marginRight: 6 }}>
                  {k}: {item.tags[k]}
                </Chip>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ---------- DATE FORMAT HELPERS ----------
// Convert ISO date string "YYYY-MM-DD" (or Date object) to "DD-MM-YYYY"
const formatDateToDDMMYYYY = (d) => {
  if (!d) return "";
  // if it's already a Date object
  let dateObj;
  if (d instanceof Date) {
    dateObj = d;
  } else if (typeof d === "string") {
    // try to parse YYYY-MM-DD or full ISO
    // Some backend fields may already be "YYYY-MM-DD" or include time
    const iso = d.trim();
    // If d looks like "YYYY-MM-DD", construct parts
    const simpleMatch = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (simpleMatch) {
      const [, y, m, day] = simpleMatch;
      return `${day}-${m}-${y}`;
    }
    // try Date parse fallback
    const parsed = new Date(iso);
    if (!isNaN(parsed.getTime())) dateObj = parsed;
    else return d; // fallback to original string if unparseable
  } else {
    return String(d);
  }

  const day = `${dateObj.getDate()}`.padStart(2, "0");
  const month = `${dateObj.getMonth() + 1}`.padStart(2, "0");
  const year = dateObj.getFullYear();
  return `${day}-${month}-${year}`;
};

// If a label might be "YYYY-MM-DD" or an object {date: 'YYYY-MM-DD'}, normalize:
const formatPossibleDateLabel = (label) => {
  if (!label) return "";
  if (typeof label === "string") return formatDateToDDMMYYYY(label);
  if (label.date) return formatDateToDDMMYYYY(label.date);
  return String(label);
};

const ItineraryGenerator = () => {
  const [formData, setFormData] = useState({
    starting_location: "",
    destination: "",
    start_date: "",
    end_date: "",
    budget: "",
    interests: "",
    travel_type: "solo",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [responseData, setResponseData] = useState(null);

  const presetInterests = ["nature", "adventure", "beach", "religious", "food", "hidden", "secret", "offbeat"];
  const [activeInterests, setActiveInterests] = useState([]);

  const [openDays, setOpenDays] = useState({});
  const toggleDay = (day) => setOpenDays((prev) => ({ ...prev, [day]: !prev[day] }));

  const user = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  }, []);

  const token = sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (message) setMessage("");

    if (e.target.name === "interests") {
      const parts = e.target.value.split(",").map((t) => t.trim()).filter(Boolean);
      setActiveInterests(parts);
    }
  };

  const validate = () => {
    if (!token) return "Authentication required. Please log in.";
    if (!formData.starting_location.trim()) return "Starting location is required.";
    if (!formData.destination.trim()) return "Destination is required.";
    if (!formData.start_date) return "Start date is required.";
    if (!formData.end_date) return "End date is required.";
    const start = new Date(formData.start_date);
    const end = new Date(formData.end_date);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return "Invalid date(s).";
    if (start > end) return "Start date must be before end date.";
    const today = new Date(); today.setHours(0, 0, 0, 0);
    if (start < today) return "Start date cannot be in the past.";
    const budgetNum = parseFloat(formData.budget);
    if (Number.isNaN(budgetNum) || budgetNum <= 0) return "Enter a valid positive budget.";
    if (budgetNum < 1000) return "Budget must be at least ₹1000.";
    return null;
  };

  const toggleInterest = (name) => {
    setActiveInterests((prev) => {
      const exists = prev.includes(name);
      const next = exists ? prev.filter((i) => i !== name) : [...prev, name];
      setFormData((p) => ({ ...p, interests: next.join(", ") }));
      return next;
    });
    if (message) setMessage("");
  };

  const handleSubmit = async (e) => {
    e && e.preventDefault();
    setResponseData(null);
    const err = validate();
    if (err) { setMessage(`❌ ${err}`); return; }
    setLoading(true);
    setMessage("");
    try {
      const interestsArr = formData.interests.split(",").map((t) => t.trim()).filter(Boolean);
      const res = await fetch("http://127.0.0.1:8000/api/generate-itinerary/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          starting_location: formData.starting_location.trim(),
          destination: formData.destination.trim(),
          start_date: formData.start_date,
          end_date: formData.end_date,
          budget: parseFloat(formData.budget),
          interests: interestsArr,
          travel_type: formData.travel_type,
        }),
      });
      const data = await res.json();

      // Always store responseData so UI can show backend warnings/explanations.
      setResponseData(data);

      if (res.ok) {
        setMessage("✅ Itinerary generated successfully!");
      } else {
        // Special handling for weather refusal from backend
        if (data && data.status === "unsafe_weather") {
          // show a strong message but keep the response data for UI
          setMessage("❌ Travel NOT recommended due to hazardous weather. You can ask for safer dates.");
        } else {
          setMessage(`❌ ${data.error || "Failed to generate itinerary"}`);
        }
      }
    } catch (err) {
      setMessage("❌ Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // --- New: fetch suggestions for safer dates
  const [suggestions, setSuggestions] = useState(null);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);

  const fetchSuggestions = async () => {
    // call /api/suggest-safer-dates/
    setSuggestions(null);
    setSuggestLoading(true);
    setMessage("");
    try {
      const interestsArr = formData.interests.split(",").map((t) => t.trim()).filter(Boolean);
      const res = await fetch("http://127.0.0.1:8000/api/suggest-safer-dates/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          starting_location: formData.starting_location.trim(),
          destination: formData.destination.trim(),
          start_date: formData.start_date,
          end_date: formData.end_date,
          budget: parseFloat(formData.budget),
          interests: interestsArr,
          travel_type: formData.travel_type,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuggestions(data.suggestions || []);
      } else {
        setMessage(`❌ ${data.error || "Failed to get suggestions"}`);
      }
    } catch (err) {
      setMessage("❌ Network error while fetching suggestions.");
    } finally {
      setSuggestLoading(false);
    }
  };

  const applySuggestion = async (suggestion) => {
    if (!suggestion) return;
    // Use formatted dates in confirmation
    const startFormatted = formatDateToDDMMYYYY(suggestion.start_date);
    const endFormatted = formatDateToDDMMYYYY(suggestion.end_date);
    const ok = window.confirm(`Apply suggested dates ${startFormatted} → ${endFormatted} and re-generate itinerary?`);
    if (!ok) return;
    // update dates and re-run handleSubmit
    setFormData((p) => ({ ...p, start_date: suggestion.start_date, end_date: suggestion.end_date }));
    setApplyLoading(true);
    try {
      // small delay to allow UI to update
      await new Promise((r) => setTimeout(r, 200));
      await handleSubmit();
    } finally {
      setApplyLoading(false);
    }
  };

  // ---------- Weather derivation from backend items ----------
  const deriveWeather = (data) => {
    if (!data?.day_wise_itinerary) return { summary: null, forecast: [], warnings: [] };
    const entries = Object.entries(data.day_wise_itinerary);
    const flat = entries.flatMap(([day, items]) =>
      items.filter((it) => it.weather).map((it) => ({ day, item: it, weather: it.weather }))
    );

    const summary = flat.length
      ? {
          temp_c: flat[0].weather.temp_c,
          condition: flat[0].weather.condition,
          humidity: flat[0].weather.humidity,
          wind_kph: Math.round((flat[0].weather.wind_speed || 0) * 3.6),
          location: data.summary?.destination || "",
          icon: null,
          uv: undefined,
        }
      : null;

    const seen = new Set();
    const forecast = [];
    for (const f of flat) {
      if (seen.has(f.day)) continue;
      seen.add(f.day);
      const label = f.weather.date || f.day;
      forecast.push({
        label,
        temp_c: f.weather.temp_c,
        condition: f.weather.condition,
        icon: null,
      });
    }

    // backend-provided weather_warnings (global) preferred; also collect per-item alerts
    const warnings = data?.weather_warnings || [];
    const perItemNotes = entries.flatMap(([day, items]) =>
      items.filter((it) => it.type === "note" && it.description).map((it) => ({ day, note: it.description }))
    );

    return { summary, forecast, warnings, perItemNotes };
  };

  const { summary: weather, forecast, warnings: backendWarnings, perItemNotes } = deriveWeather(responseData);

  const severityVariant = (() => {
    const c = (weather?.condition || "").toLowerCase();
    if (c.includes("rain") || c.includes("storm")) return "warn";
    if (c.includes("clear") || c.includes("sun")) return "ok";
    return "info";
  })();

  // --- Emergency data processing ----
  const hotelLocation = useMemo(() => {
    return responseData?.hotel_details?.location || null;
  }, [responseData]);

  const emergencyData = useMemo(() => {
    return responseData?.emergency || responseData?.emergency_services || {};
  }, [responseData]);

  const emergencyTypesOrder = ["hospital", "police", "pharmacy", "fire_station"];

  // Helper to render backend warnings list
  const renderBackendWarnings = () => {
    const list = responseData?.weather_warnings || backendWarnings || [];
    if (!list || list.length === 0) return null;
    return (
      <div style={{ marginTop: 8, textAlign: "left" }}>
        <div style={{ fontWeight: 800, marginBottom: 6 }}>Weather warnings</div>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {list.map((w, i) => (
            <li key={i} style={{ marginBottom: 6 }}>
              <div style={{ fontWeight: 700 }}>{formatPossibleDateLabel(w.date) || "Date unknown"}</div>
              <div style={{ color: gray, fontSize: 13 }}>{w.reason || JSON.stringify(w)}</div>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  // Helper render suggestions area
  const renderSuggestions = () => {
    if (!suggestions) return null;
    if (suggestions.length === 0) {
      return <div style={{ marginTop: 12, color: gray }}>No suggestions found.</div>;
    }
    return (
      <div style={{ marginTop: 12 }}>
        <SectionTitle>Suggested safer dates</SectionTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          {suggestions.map((s, idx) => (
            <Card key={idx}>
              <div style={{ fontWeight: 800 }}>{formatDateToDDMMYYYY(s.start_date)} → {formatDateToDDMMYYYY(s.end_date)}</div>
              <div style={{ marginTop: 8, color: gray }}>
                {s.safe ? (
                  <Chip bg="#dcfce7" border="#bbf7d0" color="#065f46">Safe</Chip>
                ) : s.active_alert ? (
                  <Chip bg="#fff7ed" border="#fde68a" color="#92400e">Active alert</Chip>
                ) : (
                  <Chip bg="#fef3c7" border="#fde68a" color="#92400e">Warning</Chip>
                )}
              </div>
              <div style={{ marginTop: 8, fontSize: 13, color: gray }}>
                Hazardous days: {s.hazardous_days}
              </div>
              {s.reasons && s.reasons.length > 0 && (
                <div style={{ marginTop: 8, color: gray, fontSize: 12 }}>
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>Sample reasons</div>
                  <ul style={{ margin: 0, paddingLeft: 16 }}>
                    {s.reasons.slice(0,2).map((r, i) => (
                      <li key={i}>{formatDateToDDMMYYYY(r.date)}: {r.reason}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <Button onClick={() => applySuggestion(s)} disabled={applyLoading}>
                  {applyLoading ? "Applying..." : "Apply dates"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  return (
    <UserLayout
      title="Generate Itinerary"
      children={{
        content: (
          <FormWrapper>
            <Title>Plan a Smart Trip</Title>

            <Form onSubmit={handleSubmit}>
              <div>
                <Label>Starting Location</Label>
                <Input
                  type="text"
                  name="starting_location"
                  value={formData.starting_location}
                  onChange={handleChange}
                  placeholder="e.g. Trivandrum"
                  required
                />
              </div>

              <div>
                <Label>Destination</Label>
                <Input
                  type="text"
                  name="destination"
                  value={formData.destination}
                  onChange={handleChange}
                  placeholder="e.g. Munnar"
                  required
                />
              </div>

              <div>
                <Label>Start Date</Label>
                <Input
                  type="date"
                  name="start_date"
                  value={formData.start_date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <Label>End Date</Label>
                <Input
                  type="date"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <Label>Budget (₹)</Label>
                <Input
                  type="number"
                  name="budget"
                  value={formData.budget}
                  onChange={handleChange}
                  placeholder="e.g. 5500"
                  min="1000"
                  step="100"
                  required
                />
                <Hint>Minimum ₹1000</Hint>
              </div>

              <div>
                <Label>Travel Type</Label>
                <Select
                  name="travel_type"
                  value={formData.travel_type}
                  onChange={handleChange}
                >
                  <option value="solo">Solo</option>
                  <option value="couple">Couple</option>
                  <option value="family">Family</option>
                  <option value="friends">Friends</option>
                </Select>
              </div>

              <FullWidth>
                <Label>Interests</Label>
                <Input
                  type="text"
                  name="interests"
                  value={formData.interests}
                  onChange={handleChange}
                  placeholder="e.g. nature, heritage, adventure, food"
                />
                <BadgeRow>
                  {presetInterests.map((tag) => {
                    const isActive = activeInterests.includes(tag);
                    return (
                      <Badge
                        key={tag}
                        onClick={() => toggleInterest(tag)}
                        style={{
                          cursor: "pointer",
                          background: isActive ? "#dbeafe" : "#eef2ff",
                          borderColor: isActive ? "#93c5fd" : "#e0e7ff",
                          color: isActive ? "#0b3b85" : "#19317d",
                        }}
                        title={isActive ? "Click to remove" : "Click to add"}
                      >
                        {tag}
                      </Badge>
                    );
                  })}
                </BadgeRow>
                <Hint>Click badges to add/remove interests, or type manually.</Hint>
              </FullWidth>

              <FullWidth style={{ display: "flex", gap: 12 }}>
                <Button type="submit" disabled={loading}>
                  {loading ? "Generating..." : "Generate Itinerary"}
                </Button>

                {/* when backend refused due to unsafe weather show a button to suggest safer dates */}
                {responseData && responseData.status === "unsafe_weather" && (
                  <Button
                    type="button"
                    onClick={fetchSuggestions}
                    disabled={suggestLoading}
                    style={{ background: "#f59e0b", border: "none" }}
                  >
                    {suggestLoading ? "Finding safer dates..." : "Suggest Safer Dates"}
                  </Button>
                )}
              </FullWidth>
            </Form>

            {message && <Message error={message.startsWith("❌")}>{message}</Message>}

            {/* If backend returned unsafe_weather status, show a clear warning panel */}
            {responseData && responseData.status === "unsafe_weather" && (
              <div style={{ marginTop: 12 }}>
                <WarningBanner>
                  <div style={{ fontWeight: 900, marginBottom: 6 }}>Travel not recommended — hazardous weather</div>
                  <div style={{ color: gray, fontSize: 14 }}>
                    The backend detected hazardous weather for your trip dates. We recommend changing dates or destination. Use "Suggest Safer Dates" to get recommended alternatives.
                  </div>
                  {renderBackendWarnings()}
                </WarningBanner>

                {/* render suggestions if available */}
                {renderSuggestions()}
              </div>
            )}

            {/* If we have suggestions and backend did not refuse, show the suggestions area too */}
            {suggestions && responseData && responseData.status !== "unsafe_weather" && (
              <div style={{ marginTop: 12 }}>
                {renderSuggestions()}
              </div>
            )}

            {responseData && responseData.status !== "unsafe_weather" && (
              <ResultsWrapper>
                {/* Weather highlight */}
                {weather && (
                  <WeatherWrap>
                    <SectionTitle>Weather highlight</SectionTitle>
                    <WeatherCard>
                      <div>
                        <WeatherTitle>
                          {weather.location || responseData.summary?.destination}
                        </WeatherTitle>
                        <WeatherMain>
                          <Temp>{Math.round(weather.temp_c)}°C</Temp>
                          <Condition>{weather.condition}</Condition>
                        </WeatherMain>
                        <WeatherMeta>
                          <WeatherChip variant={severityVariant}>
                            Feels like {Math.round(weather.temp_c)}°C
                          </WeatherChip>
                          {typeof weather.humidity === "number" && (
                            <WeatherChip variant="info">
                              Humidity {Math.round(weather.humidity)}%
                            </WeatherChip>
                          )}
                          {typeof weather.wind_kph === "number" && (
                            <WeatherChip variant="info">
                              Wind {Math.round(weather.wind_kph)} km/h
                            </WeatherChip>
                          )}
                          {responseData?.summary?.travel_safe === false && (
                            <WeatherChip variant="warn">Travel flagged as unsafe</WeatherChip>
                          )}
                        </WeatherMeta>
                      </div>
                      {weather.icon && <WeatherIcon src={weather.icon} alt="weather" />}
                    </WeatherCard>

                    {/* show backend warnings if any */}
                    {((responseData && responseData.weather_warnings && responseData.weather_warnings.length > 0) || (backendWarnings && backendWarnings.length > 0)) && (
                      <div>
                        <SectionTitle style={{ marginTop: 8 }}>Weather warnings</SectionTitle>
                        <WarningBanner>
                          {renderBackendWarnings()}
                          <div style={{ marginTop: 8, color: gray }}>
                            If possible, change dates or consider indoor alternatives. Items marked with <b>Weather alert</b> were skipped or swapped.
                          </div>
                        </WarningBanner>
                      </div>
                    )}

                    {forecast.length > 0 && (
                      <ForecastRow>
                        {forecast.slice(0, 5).map((f, i) => (
                          <ForecastItem key={i}>
                            <ForecastLabel>{formatPossibleDateLabel(f.label)}</ForecastLabel>
                            {f.icon && (
                              <img
                                src={f.icon}
                                alt={f.condition}
                                width={40}
                                height={40}
                                style={{ display: "inline-block" }}
                              />
                            )}
                            <ForecastTemp>{Math.round(f.temp_c)}°C</ForecastTemp>
                          </ForecastItem>
                        ))}
                      </ForecastRow>
                    )}
                  </WeatherWrap>
                )}

                <SectionTitle>Trip Overview</SectionTitle>
                <SummaryGrid>
                  <StatCard>
                    <StatLabel>Dates</StatLabel>
                    <StatValue>
                      {formatDateToDDMMYYYY(responseData.summary.start_date)} → {formatDateToDDMMYYYY(responseData.summary.end_date)}
                    </StatValue>
                  </StatCard>
                  <StatCard>
                    <StatLabel>Route</StatLabel>
                    <StatValue>
                      {responseData.summary.origin} → {responseData.summary.destination}
                    </StatValue>
                  </StatCard>
                  <StatCard>
                    <StatLabel>Budget Utilization</StatLabel>
                    <StatValue>{responseData.summary.budget_utilization}%</StatValue>
                  </StatCard>
                  <StatCard>
                    <StatLabel>Hidden Gems</StatLabel>
                    <StatValue>{responseData.summary.hidden_gems_count}</StatValue>
                  </StatCard>
                </SummaryGrid>

                <TwoCol>
                  <div>
                    <SectionTitle>Day-wise Itinerary</SectionTitle>
                    {Object.entries(responseData.day_wise_itinerary).map(([day, items], idx) => {
                      const isOpen = openDays[day] ?? idx === 0;
                      const actCount = items.filter(
                        (x) => !["travel", "hotel", "arrival"].includes(x.type)
                      ).length;
                      return (
                        <DayCard key={day}>
                          <DayHeader type="button" onClick={() => toggleDay(day)}>
                            <DayTitle>{day}</DayTitle>
                            <DayMeta>{actCount} activities</DayMeta>
                          </DayHeader>
                          {isOpen && (
                            <DayBody>
                              <Timeline>
                                {items.map((item, i) => (
                                  <TimelineItem key={i}>
                                    <TimeCol>{item.time}</TimeCol>
                                    <ActivityCard>
                                      <div>
                                        <ActivityTitle>
                                          {iconForType(item.type)} {item.activity}
                                        </ActivityTitle>
                                        <ActivityMeta>
                                          {item.duration_hours !== undefined && `Duration: ${item.duration_hours}h`}
                                          {item.description && `  •  ${item.description}`}
                                          {item.rating ? `  •  ⭐ ${item.rating}` : ""}
                                          {item.weather ? `  •  ${item.weather.condition}, ${item.weather.temp_c}°C` : ""}
                                        </ActivityMeta>
                                        <ChipRow>
                                          {item.type && <Chip>{item.type}</Chip>}
                                          {typeof item.cost === "number" && (
                                            <Chip bg="#ecfeff" border="#a5f3fc" color="#0e7490">
                                              ₹{item.cost}
                                            </Chip>
                                          )}
                                          {item.is_hidden_gem && (
                                            <Chip bg="#fef3c7" border="#fde68a" color="#92400e">
                                              Hidden Gem
                                            </Chip>
                                          )}
                                          {item.weather && /rain|storm|severe|thunder|heavy/i.test(item.weather.condition) && (
                                            <Chip bg="#fef3c7" border="#fde68a" color="#92400e">
                                              Weather alert
                                            </Chip>
                                          )}
                                          {item.type === "note" && (
                                            <Chip bg="#fff7ed" border="#fde68a" color="#92400e">
                                              Note
                                            </Chip>
                                          )}
                                        </ChipRow>
                                      </div>
                                      <div />
                                    </ActivityCard>
                                  </TimelineItem>
                                ))}
                              </Timeline>
                            </DayBody>
                          )}
                        </DayCard>
                      );
                    })}
                  </div>

                  <div>
                    <SectionTitle>Stay & Route</SectionTitle>
                    <Card>
                      <div style={{ fontWeight: 800, color: blueDark, marginBottom: 6 }}>
                        Hotel
                      </div>
                      {responseData.hotel_details ? (
                        <>
                          <div style={{ fontWeight: 700 }}>
                            {responseData.hotel_details.name}
                          </div>
                          <ActivityMeta>
                            Nights: {responseData.hotel_details.total_nights} • Nightly: ₹
                            {responseData.hotel_details.cost_per_night} • Total: ₹
                            {responseData.hotel_details.total_cost}
                          </ActivityMeta>
                        </>
                      ) : (
                        <ActivityMeta>No hotel selected</ActivityMeta>
                      )}
                    </Card>

                    <Card style={{ marginTop: 12 }}>
                      <div style={{ fontWeight: 800, color: blueDark, marginBottom: 6 }}>
                        Route
                      </div>
                      <ActivityMeta>
                        {responseData.route_info.origin} → {responseData.route_info.destination}
                      </ActivityMeta>
                      <ChipRow>
                        <Chip bg="#ecfeff" border="#a5f3fc" color="#0e7490">
                          {responseData.route_info.distance_km} km
                        </Chip>
                        <Chip bg="#ecfeff" border="#a5f3fc" color="#0e7490">
                          {responseData.route_info.duration_hours} h
                        </Chip>
                      </ChipRow>
                    </Card>

                    {/* --- Emergency Services Card --- */}
                    <SectionTitle style={{ marginTop: 12 }}>Emergency Services</SectionTitle>
                    <Card>
                      <div style={{ marginBottom: 8, fontWeight: 700, color: blueDark }}>
                        Nearest emergency services around your stay
                      </div>

                      {(!emergencyData || Object.keys(emergencyData).length === 0) && (
                        <ActivityMeta>No emergency services found for this location.</ActivityMeta>
                      )}

                      {emergencyTypesOrder.map((etype) => {
                        const list = emergencyData?.[etype] || [];
                        if (!list || list.length === 0) return null;
                        // show up to 3
                        return (
                          <div key={etype} style={{ marginTop: 10 }}>
                            <div style={{ fontWeight: 800, marginBottom: 8 }}>
                              {etype === "hospital" && "🏥 Hospitals"}
                              {etype === "police" && "👮 Police Stations"}
                              {etype === "pharmacy" && "💊 Pharmacies"}
                              {etype === "fire_station" && "🚒 Fire Stations"}
                            </div>
                            {list.slice(0, 3).map((it) => (
                              <div key={it.id} style={{ marginBottom: 8 }}>
                                <EmergencyItem hotelLoc={hotelLocation} item={it} type={etype} />
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </Card>

                    <SectionTitle>Cost Breakdown</SectionTitle>
                    <Card>
                      <ChipRow>
                        <Chip bg="#eef2ff" border="#e0e7ff" color={blueDark}>
                          Stay: ₹{responseData.cost_breakdown.accommodation}
                        </Chip>
                        <Chip bg="#eef2ff" border="#e0e7ff" color={blueDark}>
                          Activities: ₹{responseData.cost_breakdown.activities}
                        </Chip>
                        <Chip bg="#eef2ff" border="#e0e7ff" color={blueDark}>
                          Meals: ₹{responseData.cost_breakdown.meals}
                        </Chip>
                        <Chip bg="#d1fae5" border="#a7f3d0" color="#065f46">
                          Total: ₹{responseData.cost_breakdown.total}
                        </Chip>
                      </ChipRow>
                    </Card>

                    <SectionTitle style={{ marginTop: 12 }}>Summary</SectionTitle>
                    <Card>
                      <ActivityMeta>
                        Proposed: ₹{responseData.summary.proposed_budget} • Actual: ₹
                        {responseData.summary.actual_cost} • Savings: ₹
                        {responseData.summary.savings}
                      </ActivityMeta>
                      {/* show travel safety badge */}
                      <div style={{ marginTop: 10 }}>
                        {responseData.summary.travel_safe === false ? (
                          <Chip bg="#fff7ed" border="#fde68a" color="#92400e">Travel flagged as UNSAFE</Chip>
                        ) : (responseData.weather_warnings && responseData.weather_warnings.length > 0) ? (
                          <Chip bg="#fef3c7" border="#fde68a" color="#92400e">Weather warnings present</Chip>
                        ) : (
                          <Chip bg="#ecfeff" border="#a5f3fc" color="#0e7490">Travel OK</Chip>
                        )}
                      </div>
                    </Card>
                  </div>
                </TwoCol>
              </ResultsWrapper>
            )}
          </FormWrapper>
        ),
      }}
    />
  );
};

export default ItineraryGenerator;

import React, { useState, useEffect } from "react";
import styled from "styled-components";
import UserLayout from "./UserLayout"; // Adjust import path as needed

const blue = "#2563eb";
const blueDark = "#19317d";
const green = "#10b981";
const red = "#ef4444";
const gray = "#6b7280";
const orange = "#f59e0b";
const yellow = "#fbbf24";

/* ---------------- styled components (same as before) ---------------- */
const FormWrapper = styled.div`
  background: #fff;
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  max-width: 1400px;
  width: 100%;
  margin: 40px auto;
`;

const Title = styled.h2`
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 22px;
  color: ${blueDark};
  text-align: center;
`;

const ActionBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 10px;
`;

const SearchInput = styled.input`
  padding: 10px 16px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  width: 300px;
  &:focus {
    outline: none;
    border-color: ${blue};
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  margin: 20px 0;
  background: white;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
`;

const TableHeader = styled.th`
  background: ${blue};
  color: white;
  padding: 16px;
  text-align: left;
  font-weight: 600;
  font-size: 14px;
`;

const TableRow = styled.tr`
  border-bottom: 1px solid #f3f4f6;
  &:hover {
    background-color: #f9fafb;
  }
`;

const TableData = styled.td`
  padding: 16px;
  font-size: 14px;
  color: #374151;
  max-width: 200px;
  word-wrap: break-word;
`;

const StatusBadge = styled.span`
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  ${props => {
    if (props.status === "saved") {
      return `background: #dbeafe; color: ${blue};`;
    } else if (props.status === "completed") {
      return `background: #d1fae5; color: ${green};`;
    } else {
      return `background: #fef3c7; color: ${orange};`;
    }
  }}
`;

const ActionButtonContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const ActionButton = styled.button`
  padding: 8px 16px;
  margin: 0;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s;
  white-space: nowrap;

  ${props => {
    if (props.view) {
      return `
        background: ${blue};
        color: white;
        &:hover { background: ${blueDark}; }
      `;
    } else if (props.check) {
      return `
        background: ${orange};
        color: white;
        &:hover { background: #d97706; }
      `;
    } else if (props.export) {
      return `
        background: ${green};
        color: white;
        &:hover { background: #059669; }
      `;
    } else {
      return `
        background: ${gray};
        color: white;
        &:hover { background: #4b5563; }
      `;
    }
  }}

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const Modal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  overflow-y: auto;
`;

const ModalContent = styled.div`
  background: white;
  padding: 30px;
  border-radius: 12px;
  max-width: 900px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
  margin: 20px;
`;

const ItinerarySection = styled.div`
  margin-bottom: 24px;
  padding: 20px;
  background: #f9fafb;
  border-radius: 10px;
`;

const SectionTitle = styled.h3`
  font-size: 18px;
  font-weight: 600;
  color: ${blueDark};
  margin-bottom: 12px;
  border-bottom: 2px solid ${blue};
  padding-bottom: 8px;
`;

const InfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #e5e7eb;
  &:last-child {
    border-bottom: none;
  }
`;

const InfoLabel = styled.span`
  font-weight: 600;
  color: ${gray};
`;

const InfoValue = styled.span`
  color: #374151;
`;

const DayCard = styled.div`
  background: white;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 16px;
  border-left: 4px solid ${blue};
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
`;

const DayTitle = styled.h4`
  font-size: 16px;
  font-weight: 600;
  color: ${blueDark};
  margin-bottom: 12px;
`;

const ActivityItem = styled.div`
  padding: 12px;
  background: #f9fafb;
  border-radius: 6px;
  margin-bottom: 8px;
  ${props => props.hasWarning && `border-left: 3px solid ${red};`}
`;

const WarningBadge = styled.div`
  background: #fee2e2;
  color: ${red};
  padding: 8px 12px;
  border-radius: 6px;
  margin: 12px 0;
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const WeatherInfo = styled.div`
  background: #dbeafe;
  padding: 8px 12px;
  border-radius: 6px;
  margin-top: 8px;
  font-size: 12px;
  color: ${blueDark};
`;

const ModalButtons = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 2px solid #e5e7eb;
`;

const LoadingSpinner = styled.div`
  display: flex;
  justify-content: center;
  padding: 40px;
  color: ${blue};
  font-weight: 500;
`;

const ErrorMessage = styled.div`
  background: #fef2f2;
  color: ${red};
  padding: 16px;
  border-radius: 10px;
  margin: 20px 0;
  text-align: center;
  font-weight: 500;
`;

const SuccessMessage = styled.div`
  background: #f0fdf4;
  color: ${green};
  padding: 16px;
  border-radius: 10px;
  margin: 20px 0;
  text-align: center;
  font-weight: 500;
`;

const NoDataMessage = styled.div`
  text-align: center;
  padding: 40px;
  color: ${gray};
  font-size: 16px;
`;

const WarningsList = styled.div`
  background: #fef2f2;
  padding: 16px;
  border-radius: 10px;
  margin: 16px 0;
`;

const WarningItem = styled.div`
  padding: 8px;
  margin-bottom: 8px;
  background: white;
  border-radius: 6px;
  border-left: 3px solid ${red};
`;

const EmergencyList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const EmergencyItem = styled.div`
  background: white;
  padding: 10px;
  border-radius: 8px;
  border-left: 4px solid ${yellow};
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

/* ---------------- component ---------------- */
const UserItinerariesView = () => {
  const [itineraries, setItineraries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  
  const [showViewModal, setShowViewModal] = useState(false);
  const [showWeatherModal, setShowWeatherModal] = useState(false);
  const [selectedItinerary, setSelectedItinerary] = useState(null);
  const [fullItineraryData, setFullItineraryData] = useState(null);
  const [weatherUpdates, setWeatherUpdates] = useState(null);
  const [loadingAction, setLoadingAction] = useState(false);

  const token = sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

  useEffect(() => {
    fetchItineraries();
  }, []);

  // Helper function to check if start date is in the future
  const isStartDateInFuture = (startDateStr) => {
    if (!startDateStr) return false;
    
    const startDate = new Date(startDateStr);
    const today = new Date();
    
    // Set hours to 0 to compare only dates, not time
    today.setHours(0, 0, 0, 0);
    startDate.setHours(0, 0, 0, 0);
    
    return startDate > today;
  };

  const fetchItineraries = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch("http://127.0.0.1:8000/api/user/itineraries/", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setItineraries(data.itineraries || []);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || "Failed to fetch itineraries");
      }
    } catch (err) {
      setError("Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  const viewItinerary = async (itineraryId) => {
    try {
      setLoadingAction(true);
      setError("");
      const response = await fetch("http://127.0.0.1:8000/api/user/view-itinerary/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itinerary_id: itineraryId }),
      });

      if (response.ok) {
        const data = await response.json();
        setFullItineraryData(data.itinerary);
        // ensure selectedItinerary is set (for export button and title)
        const localIt = itineraries.find(it => it.id === itineraryId) || { id: itineraryId, destination: data.itinerary?.summary?.destination };
        setSelectedItinerary(localIt);
        setShowViewModal(true);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || "Failed to fetch itinerary details");
      }
    } catch (err) {
      setError("Network error occurred");
    } finally {
      setLoadingAction(false);
    }
  };

  const checkWeatherUpdates = async (itineraryId) => {
    try {
      setLoadingAction(true);
      setError("");
      const response = await fetch("http://127.0.0.1:8000/api/user/check-updates/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itinerary_id: itineraryId }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.message) {
          setMessage(data.message);
          setTimeout(() => setMessage(""), 3000);
        } else {
          setWeatherUpdates(data);
          setSelectedItinerary(itineraries.find(it => it.id === itineraryId));
          setShowWeatherModal(true);
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || "Failed to check weather updates");
      }
    } catch (err) {
      setError("Network error occurred");
    } finally {
      setLoadingAction(false);
    }
  };

  const exportToPDF = async (itineraryId, destination) => {
    try {
      setLoadingAction(true);
      setError("");
      const response = await fetch("http://127.0.0.1:8000/api/user/export-pdf/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itinerary_id: itineraryId }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `TripWise_Itinerary_${destination || 'trip'}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        
        setMessage("✅ PDF exported successfully!");
        setTimeout(() => setMessage(""), 3000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || "Failed to export PDF");
      }
    } catch (err) {
      setError("Network error occurred");
    } finally {
      setLoadingAction(false);
    }
  };

  const closeModals = () => {
    setShowViewModal(false);
    setShowWeatherModal(false);
    setFullItineraryData(null);
    setWeatherUpdates(null);
    setSelectedItinerary(null);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };

  const safeGetLocationLabel = (loc) => {
    if (!loc) return "Location";
    if (typeof loc === "string") return loc;
    if (loc.name) return loc.name;
    if (loc.lat && loc.lng) return `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`;
    return "Location";
  };

  /* ---------- New: simplified emergency renderer (no lat/lng) ---------- */
  const renderEmergencySection = (emergencyObj) => {
    if (!emergencyObj || (typeof emergencyObj === "object" && Object.keys(emergencyObj).length === 0)) {
      return <div style={{ color: gray }}>No emergency points found.</div>;
    }

    const renderEmergencyItemSimple = (item, idx) => {
      // Prefer friendly fields: name, address, phone/contact, notes
      const name = item?.name || item?.type || `Service ${idx + 1}`;
      const address = item?.address || item?.vicinity || item?.formatted_address || "";
      const phone = item?.phone || item?.contact || item?.telephone || "";
      const notes = item?.notes || item?.description || "";

      return (
        <EmergencyItem key={idx}>
          <div style={{ maxWidth: "80%" }}>
            <div style={{ fontWeight: 700 }}>{name}</div>
            {address && <div style={{ fontSize: 12, color: gray }}>{address}</div>}
            {notes && <div style={{ fontSize: 12, color: gray }}>{notes}</div>}
          </div>
          <div style={{ fontSize: 12, color: gray, textAlign: "right" }}>
            {phone ? <div>📞 {phone}</div> : <div style={{ color: "#9CA3AF" }}>No contact</div>}
          </div>
        </EmergencyItem>
      );
    };

    // emergencyObj could be array or object-with-categories
    if (Array.isArray(emergencyObj)) {
      return (
        <EmergencyList>
          {emergencyObj.map((item, idx) => renderEmergencyItemSimple(item, idx))}
        </EmergencyList>
      );
    }

    return (
      <div>
        {Object.entries(emergencyObj).map(([cat, items]) => (
          <div key={cat} style={{ marginBottom: 12 }}>
            <div style={{ fontWeight: 700, color: blueDark, marginBottom: 8 }}>{cat.toUpperCase()}</div>
            {Array.isArray(items) && items.length > 0 ? (
              <EmergencyList>
                {items.map((it, i) => renderEmergencyItemSimple(it, i))}
              </EmergencyList>
            ) : (
              <div style={{ color: gray }}>No items</div>
            )}
          </div>
        ))}
      </div>
    );
  };
  /* ------------------------------------------------------------------- */

  const filteredItineraries = itineraries.filter(it => 
    it.destination?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    it.origin?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <UserLayout
        title="My Itineraries"
        children={{
          content: (
            <FormWrapper>
              <LoadingSpinner>Loading your itineraries...</LoadingSpinner>
            </FormWrapper>
          ),
        }}
      />
    );
  }

  return (
    <UserLayout
      title="View All Itineraries"
      children={{
        content: (
          <FormWrapper>
            
            {message && <SuccessMessage>{message}</SuccessMessage>}
            {error && <ErrorMessage>{error}</ErrorMessage>}

            <ActionBar>
              <SearchInput
                type="text"
                placeholder="Search by destination or origin..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span style={{ color: gray, fontSize: "14px" }}>
                Total: {filteredItineraries.length} itineraries
              </span>
            </ActionBar>

            {filteredItineraries.length === 0 ? (
              <NoDataMessage>
                {searchTerm ? "No itineraries match your search." : "No itineraries found. Start planning your trip!"}
              </NoDataMessage>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <TableHeader>Destination</TableHeader>
                    <TableHeader>Origin</TableHeader>
                    <TableHeader>Travel Dates</TableHeader>
                    <TableHeader>Duration</TableHeader>
                    <TableHeader>Budget</TableHeader>
                    <TableHeader>Actions</TableHeader>
                  </tr>
                </thead>
                <tbody>
                  {filteredItineraries.map((itinerary) => {
                    const isFutureTrip = isStartDateInFuture(itinerary.start_date);
                    
                    return (
                      <TableRow key={itinerary.id}>
                        <TableData>
                          <strong>{itinerary.destination || "N/A"}</strong>
                        </TableData>
                        <TableData>{itinerary.origin || "N/A"}</TableData>
                        <TableData>
                          {formatDate(itinerary.start_date)} - {formatDate(itinerary.end_date)}
                        </TableData>
                        <TableData>{itinerary.total_days || 0} days</TableData>
                        <TableData>
                          {itinerary.actual_cost ? `₹${itinerary.actual_cost}` : "N/A"}
                        </TableData>
                        <TableData>
                          <ActionButtonContainer>
                            <ActionButton
                              view
                              onClick={() => viewItinerary(itinerary.id)}
                              disabled={loadingAction}
                            >
                              View
                            </ActionButton>
                            
                            {/* Only show Weather button if start date is in the future */}
                            {isFutureTrip && (
                              <ActionButton
                                check
                                onClick={() => checkWeatherUpdates(itinerary.id)}
                                disabled={loadingAction}
                              >
                                Weather
                              </ActionButton>
                            )}
                            
                            <ActionButton
                              export
                              onClick={() => exportToPDF(itinerary.id, itinerary.destination)}
                              disabled={loadingAction}
                            >
                              Export PDF
                            </ActionButton>
                          </ActionButtonContainer>
                        </TableData>
                      </TableRow>
                    );
                  })}
                </tbody>
              </Table>
            )}

            {/* View Itinerary Modal */}
            {showViewModal && fullItineraryData && (
              <Modal onClick={closeModals}>
                <ModalContent onClick={(e) => e.stopPropagation()}>
                  <Title>Itinerary Details {selectedItinerary?.destination ? `— ${selectedItinerary.destination}` : ""}</Title>

                  {/* Summary Section */}
                  <ItinerarySection>
                    <SectionTitle>Trip Summary</SectionTitle>
                    <InfoRow>
                      <InfoLabel>Destination:</InfoLabel>
                      <InfoValue>{fullItineraryData.summary?.destination || "N/A"}</InfoValue>
                    </InfoRow>
                    <InfoRow>
                      <InfoLabel>Origin:</InfoLabel>
                      <InfoValue>{fullItineraryData.summary?.origin || "N/A"}</InfoValue>
                    </InfoRow>
                    <InfoRow>
                      <InfoLabel>Duration:</InfoLabel>
                      <InfoValue>{fullItineraryData.summary?.total_days || 0} days</InfoValue>
                    </InfoRow>
                    <InfoRow>
                      <InfoLabel>Dates:</InfoLabel>
                      <InfoValue>
                        {formatDate(fullItineraryData.summary?.start_date)} - {formatDate(fullItineraryData.summary?.end_date)}
                      </InfoValue>
                    </InfoRow>
                    <InfoRow>
                      <InfoLabel>Budget:</InfoLabel>
                      <InfoValue>₹{fullItineraryData.summary?.actual_cost || 0}</InfoValue>
                    </InfoRow>
                  </ItinerarySection>

                  {/* Hotel Details */}
                  {fullItineraryData.hotel_details && (
                    <ItinerarySection>
                      <SectionTitle>Accommodation</SectionTitle>
                      <InfoRow>
                        <InfoLabel>Hotel:</InfoLabel>
                        <InfoValue>{fullItineraryData.hotel_details.name || "N/A"}</InfoValue>
                      </InfoRow>
                      {fullItineraryData.hotel_details.address && (
                        <InfoRow>
                          <InfoLabel>Address:</InfoLabel>
                          <InfoValue>{fullItineraryData.hotel_details.address}</InfoValue>
                        </InfoRow>
                      )}
                      {/* show hotel coords if present (kept minimal) */}
                      {fullItineraryData.hotel_details.location && fullItineraryData.hotel_details.location.name && (
                        <InfoRow>
                          <InfoLabel>Location:</InfoLabel>
                          <InfoValue>{fullItineraryData.hotel_details.location.name}</InfoValue>
                        </InfoRow>
                      )}
                    </ItinerarySection>
                  )}

                  {/* Emergency Details (NEW) */}
                  <ItinerarySection>
                    <SectionTitle>Emergency & Nearby Services</SectionTitle>
                    {renderEmergencySection(fullItineraryData.emergency)}
                  </ItinerarySection>

                  {/* Day-wise Itinerary */}
                  {fullItineraryData.day_wise_itinerary && (
                    <ItinerarySection>
                      <SectionTitle>Day-wise Plan</SectionTitle>
                      {Object.entries(fullItineraryData.day_wise_itinerary).map(([day, activities]) => (
                        <DayCard key={day}>
                          <DayTitle>{day}</DayTitle>
                          {activities.map((activity, idx) => (
                            <ActivityItem key={idx} hasWarning={activity.note && activity.note.includes("⚠️")}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div>
                                  <strong>{activity.time || "N/A"}</strong> - {activity.activity || "N/A"}
                                </div>
                                <div style={{ fontSize: 12, color: gray }}>
                                  {activity.duration_hours ? `${activity.duration_hours} hr` : ""}
                                </div>
                              </div>

                              {/* Location */}
                              {activity.location && (
                                <div style={{ fontSize: "12px", color: gray, marginTop: "6px" }}>
                                  📍 {safeGetLocationLabel(activity.location)}
                                </div>
                              )}

                              {/* Cost */}
                              { (activity.cost || activity.estimated_cost) && (
                                <div style={{ fontSize: "12px", color: gray, marginTop: "6px" }}>
                                  💰 Estimated Cost: ₹{activity.cost ?? activity.estimated_cost}
                                </div>
                              )}

                              {/* Rating: show only when numeric and > 0 */}
                              {typeof activity.rating === "number" && activity.rating > 0 && (
                                <div style={{ fontSize: "12px", color: gray, marginTop: "6px" }}>
                                  ⭐ Rating: {activity.rating}
                                </div>
                              )}

                              {/* Weather (if embedded) */}
                              {activity.weather && (
                                <WeatherInfo>
                                  🌤️{" "}
                                  {typeof activity.weather === "string"
                                    ? activity.weather
                                    : activity.weather.condition || activity.weather.description || JSON.stringify(activity.weather)}
                                  {" "}
                                  {activity.weather.temperature ? `| ${activity.weather.temperature}°C` : ""}
                                </WeatherInfo>
                              )}

                              {/* Note / Description */}
                              {activity.description && (
                                <div style={{ marginTop: "8px", color: "#374151" }}>
                                  {activity.description}
                                </div>
                              )}

                              {/* Warning / suggested alternative */}
                              {activity.note && (
                                <WarningBadge style={{ marginTop: "8px" }}>
                                  {activity.note}
                                </WarningBadge>
                              )}
                              {activity.suggested_alternative && (
                                <div style={{ 
                                  marginTop: "8px", 
                                  padding: "8px", 
                                  background: "#d1fae5", 
                                  borderRadius: "6px",
                                  color: green,
                                  fontSize: "12px"
                                }}>
                                  ✅ Suggested Alternative: {activity.suggested_alternative}
                                </div>
                              )}
                            </ActivityItem>
                          ))}
                        </DayCard>
                      ))}
                    </ItinerarySection>
                  )}

                  <ModalButtons>
                    <ActionButton onClick={closeModals}>Close</ActionButton>
                    <ActionButton
                      export
                      onClick={() => {
                        // keep modal open briefly to allow download trigger to start
                        exportToPDF(selectedItinerary?.id || fullItineraryData?.summary?.id || "", selectedItinerary?.destination || fullItineraryData?.summary?.destination);
                      }}
                    >
                      Export to PDF
                    </ActionButton>
                  </ModalButtons>
                </ModalContent>
              </Modal>
            )}

            {/* Weather Updates Modal */}
            {showWeatherModal && weatherUpdates && (
              <Modal onClick={closeModals}>
                <ModalContent onClick={(e) => e.stopPropagation()}>
                  <Title>Weather Updates - {selectedItinerary?.destination}</Title>

                  {weatherUpdates.change_dates_recommended && (
                    <WarningBadge>
                      ⚠️ Warning: Consider changing travel dates due to hazardous weather conditions!
                    </WarningBadge>
                  )}

                  <ItinerarySection>
                    <SectionTitle>Weather Summary</SectionTitle>
                    <InfoRow>
                      <InfoLabel>Hazardous Activities:</InfoLabel>
                      <InfoValue style={{ color: weatherUpdates.hazardous_activities > 0 ? red : green }}>
                        {weatherUpdates.hazardous_activities}
                      </InfoValue>
                    </InfoRow>
                  </ItinerarySection>

                  {weatherUpdates.warnings && weatherUpdates.warnings.length > 0 && (
                    <WarningsList>
                      <SectionTitle>⚠️ Weather Warnings</SectionTitle>
                      {weatherUpdates.warnings.map((warning, idx) => (
                        <WarningItem key={idx}>
                          <div><strong>{warning.day}</strong> - {warning.date}</div>
                          <div style={{ marginTop: "4px" }}>Activity: {warning.activity}</div>
                          <div style={{ marginTop: "4px", color: red }}>
                            <strong>Reason:</strong> {warning.reason}
                          </div>
                        </WarningItem>
                      ))}
                    </WarningsList>
                  )}

                  {weatherUpdates.updated_itinerary && (
                    <ItinerarySection>
                      <SectionTitle>Updated Day-wise Plan</SectionTitle>
                      {Object.entries(weatherUpdates.updated_itinerary).map(([day, activities]) => (
                        <DayCard key={day}>
                          <DayTitle>{day}</DayTitle>
                          {activities.map((activity, idx) => (
                            <ActivityItem 
                              key={idx}
                              hasWarning={activity.note && activity.note.includes("⚠️")}
                            >
                              <strong>{activity.time || "N/A"}</strong> - {activity.activity || "N/A"}
                              
                              {activity.note && (
                                <WarningBadge style={{ marginTop: "8px" }}>
                                  {activity.note}
                                </WarningBadge>
                              )}
                              
                              {activity.suggested_alternative && (
                                <div style={{ 
                                  marginTop: "8px", 
                                  padding: "8px", 
                                  background: "#d1fae5", 
                                  borderRadius: "6px",
                                  color: green,
                                  fontSize: "12px"
                                }}>
                                  ✅ Suggested Alternative: {activity.suggested_alternative}
                                </div>
                              )}

                              {activity.checked_weather && (
                                <WeatherInfo>
                                  🌤️ Weather: {activity.checked_weather.condition || activity.checked_weather.description || "N/A"} {activity.checked_weather.temperature ? `| ${activity.checked_weather.temperature}°C` : ""}
                                </WeatherInfo>
                              )}
                            </ActivityItem>
                          ))}
                        </DayCard>
                      ))}
                    </ItinerarySection>
                  )}

                  <ModalButtons>
                    <ActionButton onClick={closeModals}>Close</ActionButton>
                  </ModalButtons>
                </ModalContent>
              </Modal>
            )}
          </FormWrapper>
        ),
      }}
    />
  );
};

export default UserItinerariesView;

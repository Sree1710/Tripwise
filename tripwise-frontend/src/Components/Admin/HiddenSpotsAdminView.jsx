import React, { useState, useEffect } from "react";
import styled from "styled-components";
import AdminLayout from "./AdminLayout";

const blue = "#2563eb";
const blueDark = "#19317d";
const green = "#10b981";
const red = "#ef4444";
const gray = "#6b7280";
const orange = "#f59e0b";

/* ---------------- styled components (unchanged) ---------------- */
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
const HiddenBadge = styled.span`
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  background: #fef3c7;
  color: ${orange};
`;
const TagsList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
`;
const Tag = styled.span`
  padding: 4px 8px;
  background: #e5e7eb;
  border-radius: 12px;
  font-size: 11px;
  color: #374151;
`;
const ActionButtonContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: nowrap;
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
    if (props.edit) {
      return `
        background: ${blue};
        color: white;
        &:hover { background: ${blueDark}; }
      `;
    } else if (props.delete) {
      return `
        background: ${red};
        color: white;
        &:hover { background: #dc2626; }
      `;
    } else if (props.view) {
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
`;
const ModalContent = styled.div`
  background: white;
  padding: 30px;
  border-radius: 12px;
  max-width: 600px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
`;
const FormGroup = styled.div`
  margin-bottom: 20px;
`;
const Label = styled.label`
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: ${blueDark};
`;
const Input = styled.input`
  width: 100%;
  padding: 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  box-sizing: border-box;
  &:focus {
    outline: none;
    border-color: ${blue};
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }
  &:disabled {
    background-color: #f3f4f6;
    cursor: not-allowed;
  }
`;
const TextArea = styled.textarea`
  width: 100%;
  padding: 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  min-height: 100px;
  resize: vertical;
  box-sizing: border-box;
  &:focus {
    outline: none;
    border-color: ${blue};
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }
  &:disabled {
    background-color: #f3f4f6;
    cursor: not-allowed;
  }
`;
const LocationInputs = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
`;
const ModalButtons = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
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

/* ---------------- component ---------------- */
const HiddenSpotsAdminView = () => {
  const [hiddenSpots, setHiddenSpots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("");
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    destination: "",
    type: "",
    lat: "",
    lng: "",
    avg_time: "",
    estimated_cost: "",
    tags: []
  });

  const token = sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

  useEffect(() => {
    fetchHiddenSpots();
  }, []);

  /* ---------- helper: normalize location from various formats ---------- */
  const parseLocation = (loc) => {
    // Returns { lat: number | null, lng: number | null }
    if (loc === null || loc === undefined) return { lat: null, lng: null };

    // If loc looks like an object with lat/lng (plain object)
    if (typeof loc === "object") {
      const lat = loc.lat !== undefined ? Number(loc.lat) : (loc.latitude !== undefined ? Number(loc.latitude) : null);
      const lng = loc.lng !== undefined ? Number(loc.lng) : (loc.longitude !== undefined ? Number(loc.longitude) : null);
      return {
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
      };
    }

    // If loc is a string: try JSON parse, then comma-separated
    if (typeof loc === "string") {
      // trim whitespace
      const trimmed = loc.trim();
      // try JSON first
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object" && (parsed.lat !== undefined || parsed.lng !== undefined)) {
          const lat = parsed.lat !== undefined ? Number(parsed.lat) : null;
          const lng = parsed.lng !== undefined ? Number(parsed.lng) : null;
          return {
            lat: Number.isFinite(lat) ? lat : null,
            lng: Number.isFinite(lng) ? lng : null,
          };
        }
      } catch (e) {
        // not JSON - fall through to comma-separated
      }

      // try comma-separated "lat,lng"
      const parts = trimmed.split(",");
      if (parts.length >= 2) {
        const lat = Number(parts[0].trim());
        const lng = Number(parts[1].trim());
        return {
          lat: Number.isFinite(lat) ? lat : null,
          lng: Number.isFinite(lng) ? lng : null,
        };
      }
    }

    return { lat: null, lng: null };
  };

  const fetchHiddenSpots = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://127.0.0.1:8000/api/admin/hidden-spots/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Normalize location for each spot to guaranteed shape: { lat, lng }
        const normalized = data.map(s => {
          const parsed = parseLocation(s.location);
          return {
            ...s,
            location: (parsed.lat === null && parsed.lng === null) ? null : { lat: parsed.lat, lng: parsed.lng },
            avg_time: s.avg_time ?? 0,
            estimated_cost: s.estimated_cost ?? 0,
            tags: s.tags ?? []
          };
        });
        setHiddenSpots(normalized);
      } else {
        setError("Failed to fetch hidden spots");
      }
    } catch (err) {
      setError("Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  const openModal = (mode, spot = null) => {
    setModalMode(mode);
    setSelectedSpot(spot);
    if (spot) {
      // spot.location here is normalized to either null or {lat,lng}
      const parsed = parseLocation(spot.location);
      setFormData({
        name: spot.name || "",
        destination: spot.destination || "",
        type: spot.type || "",
        lat: parsed.lat !== null ? String(parsed.lat) : "",
        lng: parsed.lng !== null ? String(parsed.lng) : "",
        avg_time: spot.avg_time !== undefined ? String(spot.avg_time) : "",
        estimated_cost: spot.estimated_cost !== undefined ? String(spot.estimated_cost) : "",
        tags: spot.tags || []
      });
    } else {
      setFormData({
        name: "",
        destination: "",
        type: "",
        lat: "",
        lng: "",
        avg_time: "",
        estimated_cost: "",
        tags: []
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedSpot(null);
    setFormData({
      name: "",
      destination: "",
      type: "",
      lat: "",
      lng: "",
      avg_time: "",
      estimated_cost: "",
      tags: []
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === "tags") {
      setFormData(prev => ({
        ...prev,
        tags: value.split(",").map(tag => tag.trim()).filter(tag => tag)
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const updateHiddenSpot = async () => {
    if (!selectedSpot) return;
    try {
      // Prepare location payload only when lat/lng are valid numbers
      const latVal = formData.lat === "" ? null : Number(formData.lat);
      const lngVal = formData.lng === "" ? null : Number(formData.lng);

      const payload = {
        name: formData.name,
        destination: formData.destination,
        type: formData.type,
        avg_time: formData.avg_time === "" ? "" : parseFloat(formData.avg_time),
        estimated_cost: formData.estimated_cost === "" ? "" : parseFloat(formData.estimated_cost),
        tags: formData.tags,
      };

      if (Number.isFinite(latVal) && Number.isFinite(lngVal)) {
        // send as object; backend will accept and store as string
        payload.location = { lat: latVal, lng: lngVal };
      }

      const response = await fetch(`http://127.0.0.1:8000/api/admin/hidden-spots/${selectedSpot.id}/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      console.log("Update payload:", payload);

      if (response.ok) {
        setMessage("✅ Hidden spot updated successfully!");
        setError("");
        fetchHiddenSpots();
        closeModal();
        setTimeout(() => setMessage(""), 3000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(`❌ Error: ${errorData.error || errorData.message || "Failed to update hidden spot"}`);
      }
    } catch (err) {
      setError("❌ Network error occurred");
    }
  };

  const deleteHiddenSpot = async (spotId) => {
    if (!window.confirm("Are you sure you want to delete this hidden spot?")) {
      return;
    }

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/admin/hidden-spots/${spotId}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setMessage("✅ Hidden spot deleted successfully!");
        setError("");
        fetchHiddenSpots();
        setTimeout(() => setMessage(""), 3000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(`❌ Error: ${errorData.error || errorData.message || "Failed to delete hidden spot"}`);
      }
    } catch (err) {
      setError("❌ Network error occurred");
    }
  };

  const formatLocation = (location) => {
    const parsed = parseLocation(location);
    if (parsed.lat === null && parsed.lng === null) return "Not specified";
    return `${Number(parsed.lat).toFixed(4)}, ${Number(parsed.lng).toFixed(4)}`;
  };

  const formatTags = (tags) => {
    if (!tags || tags.length === 0) return <span style={{ color: gray }}>No tags</span>;
    return (
      <TagsList>
        {tags.map((tag, index) => (
          <Tag key={index}>{tag}</Tag>
        ))}
      </TagsList>
    );
  };

  if (loading) {
    return (
      <AdminLayout
        title="Manage Hidden Spots"
        children={{
          content: (
            <FormWrapper>
              <LoadingSpinner>Loading hidden spots...</LoadingSpinner>
            </FormWrapper>
          ),
        }}
      />
    );
  }

  return (
    <AdminLayout
      title="Manage Hidden Spots"
      children={{
        content: (
          <FormWrapper>
            {message && <SuccessMessage>{message}</SuccessMessage>}
            {error && <ErrorMessage>{error}</ErrorMessage>}

            {hiddenSpots.length === 0 ? (
              <NoDataMessage>No hidden spots found.</NoDataMessage>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <TableHeader>Name</TableHeader>
                    <TableHeader>Destination</TableHeader>
                    <TableHeader>Type</TableHeader>
                    <TableHeader>Location</TableHeader>
                    <TableHeader>Time (hrs)</TableHeader>
                    <TableHeader>Cost</TableHeader>
                    <TableHeader>Tags</TableHeader>
                    <TableHeader>Status</TableHeader>
                    <TableHeader>Actions</TableHeader>
                  </tr>
                </thead>
                <tbody>
                  {hiddenSpots.map((spot) => (
                    <TableRow key={spot.id}>
                      <TableData>{spot.name}</TableData>
                      <TableData>{spot.destination}</TableData>
                      <TableData>{spot.type || "Not specified"}</TableData>
                      <TableData>{formatLocation(spot.location)}</TableData>
                      <TableData>{spot.avg_time}</TableData>
                      <TableData>₹{spot.estimated_cost}</TableData>
                      <TableData>{formatTags(spot.tags)}</TableData>
                      <TableData>
                        <HiddenBadge>Hidden</HiddenBadge>
                      </TableData>
                      <TableData>
                        <ActionButtonContainer>
                          <ActionButton
                            edit
                            onClick={() => openModal("edit", spot)}
                          >
                            Edit
                          </ActionButton>
                          <ActionButton
                            delete
                            onClick={() => deleteHiddenSpot(spot.id)}
                          >
                            Delete
                          </ActionButton>
                        </ActionButtonContainer>
                      </TableData>
                    </TableRow>
                  ))}
                </tbody>
              </Table>
            )}

            {showModal && (
              <Modal onClick={closeModal}>
                <ModalContent onClick={(e) => e.stopPropagation()}>
                  <Title>{modalMode === "edit" ? "Edit Hidden Spot" : "View Hidden Spot"}</Title>
                  
                  <FormGroup>
                    <Label>Name</Label>
                    <Input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      disabled={modalMode === "view"}
                    />
                  </FormGroup>

                  <FormGroup>
                    <Label>Destination</Label>
                    <Input
                      type="text"
                      name="destination"
                      value={formData.destination}
                      onChange={handleInputChange}
                      disabled={modalMode === "view"}
                    />
                  </FormGroup>

                  <FormGroup>
                    <Label>Type</Label>
                    <Input
                      type="text"
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      disabled={modalMode === "view"}
                    />
                  </FormGroup>

                  <FormGroup>
                    <Label>Location</Label>
                    <LocationInputs>
                      <Input
                        type="number"
                        step="any"
                        name="lat"
                        placeholder="Latitude"
                        value={formData.lat}
                        onChange={handleInputChange}
                        disabled={modalMode === "view"}
                      />
                      <Input
                        type="number"
                        step="any"
                        name="lng"
                        placeholder="Longitude"
                        value={formData.lng}
                        onChange={handleInputChange}
                        disabled={modalMode === "view"}
                      />
                    </LocationInputs>
                  </FormGroup>

                  <FormGroup>
                    <Label>Average Time (hours)</Label>
                    <Input
                      type="number"
                      step="0.5"
                      name="avg_time"
                      value={formData.avg_time}
                      onChange={handleInputChange}
                      disabled={modalMode === "view"}
                    />
                  </FormGroup>

                  <FormGroup>
                    <Label>Estimated Cost (₹)</Label>
                    <Input
                      type="number"
                      name="estimated_cost"
                      value={formData.estimated_cost}
                      onChange={handleInputChange}
                      disabled={modalMode === "view"}
                    />
                  </FormGroup>

                  <FormGroup>
                    <Label>Tags (comma separated)</Label>
                    <TextArea
                      name="tags"
                      value={Array.isArray(formData.tags) ? formData.tags.join(", ") : formData.tags}
                      onChange={handleInputChange}
                      disabled={modalMode === "view"}
                      placeholder="hidden, offbeat, secret, nature"
                    />
                  </FormGroup>

                  <ModalButtons>
                    <ActionButton onClick={closeModal}>
                      {modalMode === "view" ? "Close" : "Cancel"}
                    </ActionButton>
                    {modalMode === "edit" && (
                      <ActionButton edit onClick={updateHiddenSpot}>
                        Update Spot
                      </ActionButton>
                    )}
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

export default HiddenSpotsAdminView;

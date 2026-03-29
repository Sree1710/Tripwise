import React, { useState, useEffect } from "react";
import styled from "styled-components";
import AdminLayout from "./AdminLayout";

const blue = "#2563eb";
const blueDark = "#19317d";
const green = "#10b981";
const red = "#ef4444";
const gray = "#6b7280";

const FormWrapper = styled.div`
  background: #fff;
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  max-width: 1200px;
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
`;

const StatusBadge = styled.span`
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  ${props => props.approved
    ? `background: #d1fae5; color: ${green};`
    : `background: #fef2f2; color: ${red};`
  }
`;

/* Action group and button styling to keep buttons side-by-side */
const ActionGroup = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
  white-space: nowrap;
`;

const ActionButton = styled.button`
  padding: 8px 16px;
  margin: 0 4px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s;
  white-space: nowrap;

  ${props => {
    if (props.approve) {
      return `
        background: ${green};
        color: white;
        &:hover { background: #059669; }
      `;
    } else if (props.reject) {
      return `
        background: ${gray};
        color: white;
        &:hover { background: #4b5563; }
      `;
    } else if (props.delete) {
      return `
        background: ${red};
        color: white;
        &:hover { background: #dc2626; }
      `;
    }
  }}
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

const DestinationAdminView = () => {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

  useEffect(() => {
    fetchDestinations();
  }, []);

  const fetchDestinations = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://127.0.0.1:8000/api/admin/destinations/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setDestinations(data);
      } else {
        setError("Failed to fetch destinations");
      }
    } catch (err) {
      setError("Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  const updateDestinationStatus = async (destinationId, approvedStatus) => {
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/admin/destinations/${destinationId}/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          approved: approvedStatus,
        }),
      });

      if (response.ok) {
        setMessage(approvedStatus ? "✅ Destination approved successfully!" : "✅ Destination rejected successfully!");
        setError("");
        fetchDestinations(); // Refresh the list
        setTimeout(() => setMessage(""), 3000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(`❌ Error: ${errorData.error || errorData.message || "Failed to update status"}`);
      }
    } catch (err) {
      setError("❌ Network error occurred");
    }
  };

  const deleteDestination = async (destinationId) => {
    if (!window.confirm("Are you sure you want to delete this destination?")) {
      return;
    }

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/admin/destinations/${destinationId}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setMessage("✅ Destination deleted successfully!");
        setError("");
        fetchDestinations(); // Refresh the list
        setTimeout(() => setMessage(""), 3000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(`❌ Error: ${errorData.message || errorData.error || "Failed to delete destination"}`);
      }
    } catch (err) {
      setError("❌ Network error occurred");
    }
  };

  const formatLocation = (location) => {
    if (!location) return "Not specified";
    // safe access in case location fields are missing
    const lat = location.lat ?? location?.latitude;
    const lng = location.lng ?? location?.longitude;
    if (lat == null || lng == null) return "Not specified";
    return `${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`;
  };

  const formatTags = (tags) => {
    if (!tags || tags.length === 0) return "No tags";
    return tags.join(", ");
  };

  if (loading) {
    return (
      <AdminLayout
        title="View Hidden Spot Suggestions"
        children={{
          content: (
            <FormWrapper>
              <Title>Destination Management</Title>
              <LoadingSpinner>Loading destinations...</LoadingSpinner>
            </FormWrapper>
          ),
        }}
      />
    );
  }

  return (
    <AdminLayout
      title="View Hidden Spot Suggestions"
      children={{
        content: (
          <FormWrapper>

            {message && <SuccessMessage>{message}</SuccessMessage>}
            {error && <ErrorMessage>{error}</ErrorMessage>}

            {destinations.length === 0 ? (
              <NoDataMessage>No destination suggestions found.</NoDataMessage>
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
                  {destinations.map((dest) => (
                    <TableRow key={dest.id}>
                      <TableData>{dest.name}</TableData>
                      <TableData>{dest.destination}</TableData>
                      <TableData>{dest.type || "Not specified"}</TableData>
                      <TableData>{formatLocation(dest.location)}</TableData>
                      <TableData>{dest.avg_time}</TableData>
                      <TableData>₹{dest.estimated_cost}</TableData>
                      <TableData>{formatTags(dest.tags)}</TableData>
                      <TableData>
                        <StatusBadge approved={dest.approved}>
                          {dest.approved ? "Approved" : "Pending"}
                        </StatusBadge>
                      </TableData>
                      <TableData>
                        <ActionGroup>
                          {!dest.approved ? (
                            <ActionButton
                              approve
                              onClick={() => updateDestinationStatus(dest.id, true)}
                            >
                              Approve
                            </ActionButton>
                          ) : (
                            <ActionButton
                              reject
                              onClick={() => updateDestinationStatus(dest.id, false)}
                            >
                              Reject
                            </ActionButton>
                          )}

                          <ActionButton
                            delete
                            onClick={() => deleteDestination(dest.id)}
                          >
                            Delete
                          </ActionButton>
                        </ActionGroup>
                      </TableData>
                    </TableRow>
                  ))}
                </tbody>
              </Table>
            )}
          </FormWrapper>
        ),
      }}
    />
  );
};

export default DestinationAdminView;

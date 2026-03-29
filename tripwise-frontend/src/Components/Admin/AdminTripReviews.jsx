import React, { useState, useEffect } from "react";
import styled from "styled-components";
import UserLayout from "./AdminLayout";

const blue = "#2563eb";
const blueDark = "#19317d";

const PageWrapper = styled.div`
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

const CountBadge = styled.div`
  display: inline-block;
  background: ${blue};
  color: #fff;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 20px;
`;

const TableWrapper = styled.div`
  overflow-x: auto;
  margin-top: 20px;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
`;

const Thead = styled.thead`
  background: ${blue};
  color: #fff;
`;

const Th = styled.th`
  padding: 14px 12px;
  text-align: left;
  font-weight: 600;
  font-size: 14px;
  border-bottom: 2px solid ${blueDark};
`;

const Tbody = styled.tbody`
  tr:nth-child(even) {
    background: #f9fafb;
  }
  tr:hover {
    background: #f1f5f9;
  }
`;

const Td = styled.td`
  padding: 14px 12px;
  border-bottom: 1px solid #e5e7eb;
  color: #374151;
`;

const RatingBadge = styled.span`
  display: inline-block;
  background: ${(props) =>
    props.rating >= 4 ? "#10b981" : props.rating >= 3 ? "#f59e0b" : "#ef4444"};
  color: #fff;
  padding: 4px 10px;
  border-radius: 6px;
  font-weight: 600;
  font-size: 13px;
`;

const ReviewText = styled.div`
  max-width: 300px;
  white-space: normal;
  word-wrap: break-word;
`;

const Message = styled.div`
  margin-top: 18px;
  padding: 16px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  text-align: center;
  background: ${(props) => (props.error ? "#fee2e2" : "#d1fae5")};
  color: ${(props) => (props.error ? "#dc2626" : "#059669")};
`;

const LoadingText = styled.div`
  text-align: center;
  padding: 40px;
  font-size: 16px;
  color: ${blue};
  font-weight: 500;
`;

const NoDataText = styled.div`
  text-align: center;
  padding: 40px;
  font-size: 16px;
  color: #6b7280;
  font-weight: 500;
`;

const AdminTripReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const token =
    sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    if (!token) {
      setMessage("Authentication required. Please log in.");
      setError(true);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("http://127.0.0.1:8000/api/admin/viewreview/", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setMessage("");
        setError(false);
      } else {
        const errorData = await res.json();
        setMessage(`❌ Error: ${errorData.message || "Failed to fetch reviews"}`);
        setError(true);
      }
    } catch (err) {
      setMessage("❌ Network error. Please try again.");
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "Invalid Date";
    }
  };

  const formatDateTime = (dateString) => {
        if (!dateString) return 'N/A';

        const date = new Date(dateString);

        // Convert to IST (UTC + 5:30)
        const istDate = new Date(date.getTime() + (5.5 * 60 * 60 * 1000));

        return istDate.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
            timeZone: 'Asia/Kolkata'
        });
    };

  return (
    <UserLayout
      title="View User Reviews"
      children={{
        content: (
          <PageWrapper>

            {message && <Message error={error}>{message}</Message>}

            {loading ? (
              <LoadingText>Loading reviews...</LoadingText>
            ) : reviews.length === 0 ? (
              <NoDataText>No reviews found.</NoDataText>
            ) : (
              <>
                <CountBadge>Total Reviews: {reviews.length}</CountBadge>

                <TableWrapper>
                  <Table>
                    <Thead>
                      <tr>
                        <Th>User Name</Th>
                        <Th>Origin</Th>
                        <Th>Destination</Th>
                        <Th>Rating</Th>
                        <Th>Review</Th>
                        <Th>Start Date</Th>
                        <Th>End Date</Th>
                        <Th>Created At</Th>
                      </tr>
                    </Thead>
                    <Tbody>
                      {reviews.map((review) => (
                        <tr key={review.id}>
                          <Td>{review.user_name}</Td>
                          <Td>{review.origin || "N/A"}</Td>
                          <Td>{review.destination || "N/A"}</Td>
                          <Td>
                            {review.rating ? (
                              <RatingBadge rating={review.rating}>
                                ⭐ {review.rating.toFixed(1)}
                              </RatingBadge>
                            ) : (
                              "N/A"
                            )}
                          </Td>
                          <Td>
                            <ReviewText>
                              {review.review || "No review provided"}
                            </ReviewText>
                          </Td>
                          <Td>{formatDate(review.start_date)}</Td>
                          <Td>{formatDate(review.end_date)}</Td>
                          <Td>{formatDateTime(review.created_at)}</Td>
                        </tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableWrapper>
              </>
            )}
          </PageWrapper>
        ),
      }}
    />
  );
};

export default AdminTripReviews;

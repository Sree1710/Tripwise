import React, { useState, useEffect } from "react";
import styled from "styled-components";
import AdminLayout from "./AdminLayout";

const blue = "#2563eb";
const blueDark = "#19317d";
const gray = "#6b7280";
const lightGray = "#f8fafc";
// const green = "#10b981";
// const yellow = "#f59e0b";

const Container = styled.div`
  max-width: 1400px;
  margin: 40px auto;
  padding: 0 20px;
`;

const Header = styled.div`
  background: #fff;
  padding: 30px 40px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  margin-bottom: 30px;
`;

const Title = styled.h2`
  font-size: 28px;
  font-weight: 700;
  color: ${blueDark};
  margin: 0;
`;

const StatsRow = styled.div`
  display: flex;
  gap: 20px;
  margin-top: 20px;

  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const StatCard = styled.div`
  flex: 1;
  background: ${(props) => props.bg || lightGray};
  padding: 20px;
  border-radius: 12px;
  text-align: center;
`;

const StatNumber = styled.div`
  font-size: 32px;
  font-weight: 700;
  color: ${blueDark};
`;

const StatLabel = styled.div`
  font-size: 14px;
  color: ${gray};
  margin-top: 8px;
`;

const FilterSection = styled.div`
  background: #fff;
  padding: 20px 30px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  margin-bottom: 30px;
  display: flex;
  gap: 15px;
  align-items: center;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

const FilterLabel = styled.span`
  font-weight: 600;
  color: ${blueDark};
  font-size: 15px;
`;

const FilterButton = styled.button`
  padding: 10px 20px;
  border: 2px solid ${(props) => (props.active ? blue : "#ddd")};
  background: ${(props) => (props.active ? blue : "#fff")};
  color: ${(props) => (props.active ? "#fff" : gray)};
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: 0.2s;

  &:hover {
    border-color: ${blue};
    background: ${(props) => (props.active ? blueDark : lightGray)};
  }
`;

const ComplaintsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const ComplaintCard = styled.div`
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  padding: 30px;
  transition: 0.2s;
  display: flex;
  flex-direction: column;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
  }
`;

const ComplaintHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: start;
  margin-bottom: 16px;
  gap: 12px;

  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const ComplaintSubject = styled.h3`
  font-size: 18px;
  font-weight: 600;
  color: ${blueDark};
  margin: 0;
  flex: 1;
`;

const StatusBadge = styled.span`
  display: inline-block;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  background: ${(props) => (props.replied ? "#dcfce7" : "#fef3c7")};
  color: ${(props) => (props.replied ? "#166534" : "#92400e")};
`;

const ComplaintMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
`;

const MetaItem = styled.div`
  font-size: 13px;
  color: ${gray};
`;

const MetaLabel = styled.span`
  font-weight: 600;
  color: ${blueDark};
  margin-right: 6px;
`;

const ComplaintMessage = styled.p`
  font-size: 15px;
  color: ${gray};
  line-height: 1.6;
  margin-bottom: 20px;
  padding: 16px;
  background: ${lightGray};
  border-radius: 10px;
`;

const ExistingReply = styled.div`
  background: #f0f9ff;
  border-left: 4px solid ${blue};
  padding: 16px;
  border-radius: 10px;
  margin-bottom: 20px;
`;

const ReplyLabel = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: ${blue};
  margin-bottom: 8px;
`;

const ReplyText = styled.p`
  font-size: 14px;
  color: ${blueDark};
  margin: 0;
  line-height: 1.5;
`;

const ReplyForm = styled.form`
  margin-top: auto;
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: 14px;
  border: 1px solid #ddd;
  border-radius: 10px;
  outline: none;
  font-size: 15px;
  min-height: 100px;
  resize: vertical;
  font-family: inherit;

  &:focus {
    border-color: ${blue};
  }
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 12px;
`;

const Button = styled.button`
  background: ${(props) => (props.secondary ? gray : blue)};
  color: #fff;
  padding: 12px 24px;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s;

  &:hover {
    background: ${(props) => (props.secondary ? "#4b5563" : blueDark)};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const LoadingState = styled.div`
  text-align: center;
  color: ${gray};
  padding: 60px 20px;
  font-size: 16px;
`;

const EmptyState = styled.div`
  text-align: center;
  color: ${gray};
  font-style: italic;
  padding: 60px 20px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  grid-column: 1 / -1;
`;

const Message = styled.div`
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 12px;
  background: ${(props) => (props.error ? "#fee2e2" : "#dcfce7")};
  color: ${(props) => (props.error ? "#991b1b" : "#166534")};
`;

const AdminComplaintsManagement = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [replyTexts, setReplyTexts] = useState({});
  const [submitting, setSubmitting] = useState({});
  const [messages, setMessages] = useState({});

  const token =
    sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

  const fetchComplaints = async () => {
    if (!token) return;

    try {
      setLoading(true);
      const res = await fetch(
        "http://127.0.0.1:8000/api/admin/complaints/",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        const data = await res.json();
        setComplaints(data || []);
      } else {
        console.error("Failed to fetch complaints");
      }
    } catch (err) {
      console.error("Network error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleReplyChange = (complaintId, value) => {
    setReplyTexts((prev) => ({ ...prev, [complaintId]: value }));
  };

  const handleSubmitReply = async (e, complaintId) => {
    e.preventDefault();

    const replyText = replyTexts[complaintId]?.trim();

    if (!replyText) {
      setMessages((prev) => ({
        ...prev,
        [complaintId]: { text: "Reply cannot be empty", error: true },
      }));
      return;
    }

    try {
      setSubmitting((prev) => ({ ...prev, [complaintId]: true }));

      const res = await fetch(
        "http://127.0.0.1:8000/api/admin/complaints/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            complaint_id: complaintId,
            reply: replyText,
          }),
        }
      );

      if (res.ok) {
        setMessages((prev) => ({
          ...prev,
          [complaintId]: { text: "✅ Reply sent successfully!", error: false },
        }));
        setReplyTexts((prev) => ({ ...prev, [complaintId]: "" }));

        setTimeout(() => {
          fetchComplaints();
          setMessages((prev) => {
            const newMessages = { ...prev };
            delete newMessages[complaintId];
            return newMessages;
          });
        }, 1500);
      } else {
        const errorData = await res.json();
        setMessages((prev) => ({
          ...prev,
          [complaintId]: {
            text: `❌ ${errorData.message || "Failed to send reply"}`,
            error: true,
          },
        }));
      }
    } catch (err) {
      setMessages((prev) => ({
        ...prev,
        [complaintId]: { text: "❌ Network error. Please try again.", error: true },
      }));
    } finally {
      setSubmitting((prev) => ({ ...prev, [complaintId]: false }));
    }
  };

  const filteredComplaints = complaints.filter((complaint) => {
    if (filter === "pending") return !complaint.has_reply;
    if (filter === "replied") return complaint.has_reply;
    return true;
  });

  const totalComplaints = complaints.length;
  const pendingCount = complaints.filter((c) => !c.has_reply).length;
  const repliedCount = complaints.filter((c) => c.has_reply).length;

  const formatDate = (dateString) => {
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

  if (loading) {
    return (
      <AdminLayout
        title="Manage Complaints"
        children={{
          content: (
            <Container>
              <LoadingState>Loading complaints...</LoadingState>
            </Container>
          ),
        }}
      />
    );
  }

  return (
    <AdminLayout
      title="View Complaints"
      children={{
        content: (
          <Container>
            <Header>
              <StatsRow>
                <StatCard bg="#dbeafe">
                  <StatNumber>{totalComplaints}</StatNumber>
                  <StatLabel>Total Complaints</StatLabel>
                </StatCard>
                <StatCard bg="#fef3c7">
                  <StatNumber>{pendingCount}</StatNumber>
                  <StatLabel>Pending</StatLabel>
                </StatCard>
                <StatCard bg="#dcfce7">
                  <StatNumber>{repliedCount}</StatNumber>
                  <StatLabel>Resolved</StatLabel>
                </StatCard>
              </StatsRow>
            </Header>

            <FilterSection>
              <FilterLabel>Filter:</FilterLabel>
              <FilterButton
                active={filter === "all"}
                onClick={() => setFilter("all")}
              >
                All Complaints
              </FilterButton>
              <FilterButton
                active={filter === "pending"}
                onClick={() => setFilter("pending")}
              >
                Pending ({pendingCount})
              </FilterButton>
              <FilterButton
                active={filter === "replied"}
                onClick={() => setFilter("replied")}
              >
                Resolved ({repliedCount})
              </FilterButton>
            </FilterSection>

            <ComplaintsGrid>
              {filteredComplaints.length === 0 ? (
                <EmptyState>
                  No {filter === "all" ? "" : filter} complaints found
                </EmptyState>
              ) : (
                filteredComplaints.map((complaint) => (
                  <ComplaintCard key={complaint.id}>
                    <ComplaintHeader>
                      <ComplaintSubject>{complaint.subject}</ComplaintSubject>
                      <StatusBadge replied={complaint.has_reply}>
                        {complaint.has_reply ? "Resolved" : "Pending"}
                      </StatusBadge>
                    </ComplaintHeader>

                    <ComplaintMeta>
                      <MetaItem>
                        <MetaLabel>User:</MetaLabel>
                        {complaint.user_name
                          ? `${complaint.user_name}`
                          : complaint.user_id}
                      </MetaItem>
                      <MetaItem>
                        <MetaLabel>Submitted:</MetaLabel>
                        {formatDate(complaint.created_at)}
                      </MetaItem>
                      {complaint.has_reply && complaint.updated_at && (
                        <MetaItem>
                          <MetaLabel>Replied:</MetaLabel>
                          {formatDate(complaint.updated_at)}
                        </MetaItem>
                      )}
                    </ComplaintMeta>

                    <ComplaintMessage>{complaint.message}</ComplaintMessage>

                    {complaint.has_reply && complaint.reply && (
                      <ExistingReply>
                        <ReplyLabel>Your Reply:</ReplyLabel>
                        <ReplyText>{complaint.reply}</ReplyText>
                      </ExistingReply>
                    )}

                    {messages[complaint.id] && (
                      <Message error={messages[complaint.id].error}>
                        {messages[complaint.id].text}
                      </Message>
                    )}

                    <ReplyForm onSubmit={(e) => handleSubmitReply(e, complaint.id)}>
                      <TextArea
                        placeholder={
                          complaint.has_reply
                            ? "Update your reply..."
                            : "Write your reply to the user..."
                        }
                        value={replyTexts[complaint.id] || ""}
                        onChange={(e) =>
                          handleReplyChange(complaint.id, e.target.value)
                        }
                        required
                      />
                      <ButtonGroup>
                        <Button
                          type="submit"
                          disabled={submitting[complaint.id]}
                        >
                          {submitting[complaint.id]
                            ? "Sending..."
                            : complaint.has_reply
                            ? "Update Reply"
                            : "Send Reply"}
                        </Button>
                        {replyTexts[complaint.id] && (
                          <Button
                            type="button"
                            secondary
                            onClick={() => handleReplyChange(complaint.id, "")}
                          >
                            Clear
                          </Button>
                        )}
                      </ButtonGroup>
                    </ReplyForm>
                  </ComplaintCard>
                ))
              )}
            </ComplaintsGrid>
          </Container>
        ),
      }}
    />
  );
};

export default AdminComplaintsManagement;

import React, { useState, useEffect } from "react";
import styled from "styled-components";
import UserLayout from "./UserLayout";

const blue = "#2563eb";
const blueDark = "#19317d";
const gray = "#6b7280";
const lightGray = "#f8fafc";

const Container = styled.div`
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: 30px;
  max-width: 1400px;
  margin: 40px auto;
  padding: 0 20px;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
    gap: 20px;
  }
`;

const FormWrapper = styled.div`
  background: #fff;
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
`;

const SidebarWrapper = styled.div`
  background: #fff;
  padding: 30px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  max-height: 600px;
  overflow-y: auto;

  @media (max-width: 1024px) {
    order: -1;
    max-height: 400px;
  }
`;

const Title = styled.h2`
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 22px;
  color: ${blueDark};
  text-align: center;
`;

const SidebarTitle = styled.h3`
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 20px;
  color: ${blueDark};
`;

const Form = styled.form`
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
`;

const Label = styled.label`
  font-weight: 500;
  color: ${blueDark};
  font-size: 15px;
  display: block;
  margin-bottom: 6px;
`;

const Input = styled.input`
  width: 100%;
  padding: 14px;
  border: 1px solid #ddd;
  border-radius: 10px;
  outline: none;
  font-size: 15px;
  &:focus {
    border-color: ${blue};
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: 14px;
  border: 1px solid #ddd;
  border-radius: 10px;
  outline: none;
  font-size: 15px;
  min-height: 120px;
  resize: vertical;
  &:focus {
    border-color: ${blue};
  }
`;

const Button = styled.button`
  background: ${blue};
  color: #fff;
  padding: 16px;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s;
  width: 100%;
  &:hover {
    background: ${blueDark};
  }
`;

const Message = styled.div`
  margin-top: 18px;
  font-size: 15px;
  font-weight: 500;
  text-align: center;
  color: ${(props) => (props.error ? "red" : "green")};
`;

const ComplaintCard = styled.div`
  background: ${lightGray};
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
  transition: 0.2s;

  &:hover {
    border-color: ${blue};
    transform: translateY(-1px);
  }
`;

const ComplaintSubject = styled.h4`
  font-size: 16px;
  font-weight: 600;
  color: ${blueDark};
  margin-bottom: 8px;
`;

const ComplaintMessage = styled.p`
  font-size: 14px;
  color: ${gray};
  margin-bottom: 12px;
  line-height: 1.4;
`;

const ComplaintDate = styled.div`
  font-size: 12px;
  color: ${gray};
  margin-bottom: 12px;
`;

const StatusBadge = styled.span`
  display: inline-block;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  background: ${(props) => props.replied ? "#dcfce7" : "#fef3c7"};
  color: ${(props) => props.replied ? "#166534" : "#92400e"};
`;

const AdminReply = styled.div`
  background: #f0f9ff;
  border-left: 4px solid ${blue};
  padding: 12px;
  border-radius: 8px;
  margin-top: 12px;
`;

const AdminReplyLabel = styled.div`
  font-size: 12px;
  font-weight: 600;
  color: ${blue};
  margin-bottom: 6px;
`;

const AdminReplyText = styled.p`
  font-size: 14px;
  color: ${blueDark};
  margin: 0;
  line-height: 1.4;
`;

const EmptyState = styled.div`
  text-align: center;
  color: ${gray};
  font-style: italic;
  padding: 40px 20px;
`;

const LoadingState = styled.div`
  text-align: center;
  color: ${gray};
  padding: 20px;
`;

const ComplaintsInbox = () => {
  const [formData, setFormData] = useState({
    subject: "",
    message: "",
  });

  const [message, setMessage] = useState("");
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const user = JSON.parse(sessionStorage.getItem("user"));
  const token =
    sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

  // Fetch user complaints
  const fetchComplaints = async () => {
    if (!user || !token) return;

    try {
      setLoading(true);
      const res = await fetch(`http://127.0.0.1:8000/api/user/viewcomplaints/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setComplaints(data.complaints || []);
      }
    } catch (err) {
      console.error("Failed to fetch complaints:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user || !token) {
      setMessage("You must be logged in to submit a complaint.");
      return;
    }

    try {
      const res = await fetch("http://127.0.0.1:8000/api/user/complaint/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          user_id: user.id,
          subject: formData.subject,
          message: formData.message,
        }),
      });

      if (res.ok) {
        setMessage("✅ Complaint submitted successfully!");
        setFormData({
          subject: "",
          message: "",
        });
        // Refresh complaints list
        fetchComplaints();

        // Auto-clear message after 3 seconds
        setTimeout(() => setMessage(""), 3000);
      } else {
        const errorData = await res.json();
        setMessage(`❌ Error: ${errorData.error || "Failed to submit complaint"}`);
      }
    } catch (err) {
      setMessage("❌ Network error. Please try again.");
    }
  };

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

  return (
    <UserLayout
      title="File Complaint"
      children={{
        content: (
          <Container>
            {/* Complaint Form */}
            <FormWrapper>
              <Form onSubmit={handleSubmit}>
                <div>
                  <Label>Subject</Label>
                  <Input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="Brief description of your complaint"
                    required
                  />
                </div>

                <div>
                  <Label>Message</Label>
                  <TextArea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Describe your complaint in detail..."
                    required
                  />
                </div>

                <Button type="submit">Submit Complaint</Button>
              </Form>

              {message && (
                <Message error={message.startsWith("❌")}>{message}</Message>
              )}
            </FormWrapper>

            {/* Complaints Sidebar */}
            <SidebarWrapper>
              <SidebarTitle>Your Complaints</SidebarTitle>

              {loading ? (
                <LoadingState>Loading complaints...</LoadingState>
              ) : complaints.length === 0 ? (
                <EmptyState>No complaints submitted yet</EmptyState>
              ) : (
                complaints.map((complaint) => (
                  <ComplaintCard key={complaint.id}>
                    <ComplaintSubject>{complaint.subject}</ComplaintSubject>
                    <ComplaintDate>
                      Submitted: {formatDate(complaint.created_at)}
                    </ComplaintDate>
                    <ComplaintMessage>{complaint.message}</ComplaintMessage>

                    <StatusBadge replied={!!complaint.admin_reply}>
                      {complaint.admin_reply ? "Replied" : "Pending"}
                    </StatusBadge>

                    {complaint.admin_reply && (
                      <AdminReply>
                        <AdminReplyLabel>Admin Response:</AdminReplyLabel>
                        <AdminReplyText>{complaint.admin_reply}</AdminReplyText>
                        {complaint.reply_date && (
                          <ComplaintDate style={{ marginTop: '8px', marginBottom: '0' }}>
                            Replied: {formatDate(complaint.reply_date)}
                          </ComplaintDate>
                        )}
                      </AdminReply>
                    )}
                  </ComplaintCard>
                ))
              )}
            </SidebarWrapper>
          </Container>
        ),
      }}
    />
  );
};

export default ComplaintsInbox;

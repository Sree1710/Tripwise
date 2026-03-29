import React, { useState } from "react";
import styled from "styled-components";
import UserLayout from "./UserLayout";

const blue = "#2563eb";
const blueDark = "#19317d";

const FormWrapper = styled.div`
  background: #fff;
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  max-width: 900px;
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

const Form = styled.form`
  display: grid;
  grid-template-columns: repeat(2, 1fr); /* 2-column layout */
  gap: 20px;
`;

const FullWidth = styled.div`
  grid-column: span 2; /* makes element take full row */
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
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const Message = styled.div`
  margin-top: 18px;
  font-size: 15px;
  font-weight: 500;
  text-align: center;
  color: ${(props) => (props.error ? "red" : "green")};
`;

const SuggestDestination = () => {
  const [formData, setFormData] = useState({
    name: "",
    destination: "",
    lat: "",
    lng: "",
    avg_time: "",
    estimated_cost: "",
    tags: "",
    type: "",
  });

  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // safer user id lookup (maybe user.id or user._id depending on backend)
  const rawUser = sessionStorage.getItem("user");
  const user = rawUser ? JSON.parse(rawUser) : null;
  const userId = (user && (user.id || user._id || user.user_id)) || null;

  const token =
    sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

    // Clear any existing message when user starts typing
    if (message) {
      setMessage("");
    }
  };

  const validateBeforeSubmit = () => {
    // basic checks
    if (!userId || !token) {
      setMessage("❌ You must be logged in to suggest a destination.");
      return false;
    }
    if (!formData.name.trim()) {
      setMessage("❌ Name is required.");
      return false;
    }
    if (!formData.destination.trim()) {
      setMessage("❌ Destination is required.");
      return false;
    }
    // lat/lng must be valid numbers
    const lat = Number(formData.lat);
    const lng = Number(formData.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setMessage("❌ Valid latitude and longitude are required.");
      return false;
    }
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) {
      setMessage("❌ Latitude or longitude out of valid range.");
      return false;
    }
    // avg_time and estimated_cost optional but if provided should be numbers
    if (formData.avg_time !== "" && !Number.isFinite(Number(formData.avg_time))) {
      setMessage("❌ Average time must be a number.");
      return false;
    }
    if (formData.estimated_cost !== "" && !Number.isFinite(Number(formData.estimated_cost))) {
      setMessage("❌ Estimated cost must be a number.");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateBeforeSubmit()) return;

    setIsSubmitting(true);
    setMessage("");

    // ensure tags array
    const tagsArray =
      formData.tags && formData.tags.trim()
        ? formData.tags.split(",").map((t) => t.trim()).filter(Boolean)
        : [];

    const payload = {
      user_id: userId,
      name: formData.name.trim(),
      destination: formData.destination.trim(),
      avg_time: formData.avg_time === "" ? "" : parseFloat(formData.avg_time),
      estimated_cost:
        formData.estimated_cost === "" ? "" : parseFloat(formData.estimated_cost),
      tags: tagsArray,
      type: formData.type.trim(),
      location: {
        lat: parseFloat(formData.lat),
        lng: parseFloat(formData.lng),
      },
    };

    try {
      const res = await fetch("http://127.0.0.1:8000/api/user/suggest/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setMessage("✅ Destination suggestion submitted successfully!");
        setFormData({
          name: "",
          destination: "",
          lat: "",
          lng: "",
          avg_time: "",
          estimated_cost: "",
          tags: "",
          type: "",
        });
      } else {
        // try to show backend error message
        const errBody = await res.json().catch(() => null);
        const serverMsg =
          errBody?.error || errBody?.message || errBody?.detail || "Failed to submit.";
        setMessage(`❌ Error: ${serverMsg}`);
      }
    } catch (err) {
      setMessage("❌ Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <UserLayout
      title="Suggest Hidden Spots"
      children={{
        content: (
          <FormWrapper>
            <Form onSubmit={handleSubmit}>
              <div>
                <Label>Name</Label>
                <Input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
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
                  required
                />
              </div>

              <div>
                <Label>Latitude</Label>
                <Input
                  type="number"
                  step="0.0001"
                  name="lat"
                  value={formData.lat}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <Label>Longitude</Label>
                <Input
                  type="number"
                  step="0.0001"
                  name="lng"
                  value={formData.lng}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <Label>Average Time (hours)</Label>
                <Input
                  type="number"
                  step="0.1"
                  name="avg_time"
                  value={formData.avg_time}
                  onChange={handleChange}
                />
              </div>

              <div>
                <Label>Estimated Cost</Label>
                <Input
                  type="number"
                  name="estimated_cost"
                  value={formData.estimated_cost}
                  onChange={handleChange}
                />
              </div>

              <div>
                <Label>Tags (comma separated)</Label>
                <Input
                  type="text"
                  name="tags"
                  value={formData.tags}
                  onChange={handleChange}
                  placeholder="e.g. nature, adventure, hidden"
                />
              </div>

              <div>
                <Label>Type</Label>
                <Input
                  type="text"
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  placeholder="e.g. viewpoint, restaurant, hotel"
                />
              </div>

              <FullWidth>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : "Submit Suggestion"}
                </Button>
              </FullWidth>
            </Form>

            {message && <Message error={message.startsWith("❌")}>{message}</Message>}
          </FormWrapper>
        ),
      }}
    />
  );
};

export default SuggestDestination;

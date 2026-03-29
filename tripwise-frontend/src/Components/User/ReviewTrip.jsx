import React, { useState, useEffect } from "react";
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

const TabContainer = styled.div`
  display: flex;
  border-bottom: 2px solid #f0f0f0;
  margin-bottom: 30px;
`;

const Tab = styled.button`
  flex: 1;
  padding: 12px 20px;
  background: ${props => props.active ? blue : 'transparent'};
  color: ${props => props.active ? 'white' : blueDark};
  border: none;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  &:hover {
    background: ${props => props.active ? blue : '#f0f8ff'};
  }
`;

const Form = styled.form`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
`;

const FullWidth = styled.div`
  grid-column: span 2;
`;

const Label = styled.label`
  font-weight: 500;
  color: ${blueDark};
  font-size: 15px;
  display: block;
  margin-bottom: 6px;
`;

const Select = styled.select`
  width: 100%;
  padding: 14px;
  border: 1px solid #ddd;
  border-radius: 10px;
  outline: none;
  font-size: 15px;
  background: white;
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

const StarRating = styled.div`
  display: flex;
  gap: 2px;
  margin-bottom: 10px;
`;

const StarContainer = styled.div`
  position: relative;
  display: inline-block;
  cursor: pointer;
  margin-right: 2px;
`;

const Star = styled.span`
  font-size: 24px;
  color: #ddd;
  transition: color 0.2s;
  position: relative;
  display: inline-block;
  user-select: none;
  
  &.filled {
    color: #ffc107;
  }
  
  &.half-filled {
    background: linear-gradient(90deg, #ffc107 50%, #ddd 50%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    
    /* Fallback for browsers that don't support background-clip: text */
    @supports not (-webkit-background-clip: text) {
      position: relative;
      color: #ddd;
      
      &::before {
        content: '★';
        position: absolute;
        left: 0;
        top: 0;
        width: 50%;
        overflow: hidden;
        color: #ffc107;
      }
    }
  }
`;

const HalfStarOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 50%;
  height: 100%;
  z-index: 1;
  cursor: pointer;
`;

const FullStarOverlay = styled.div`
  position: absolute;
  top: 0;
  right: 0;
  width: 50%;
  height: 100%;
  z-index: 1;
  cursor: pointer;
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

const ReviewCard = styled.div`
  background: #f8f9fa;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  border-left: 4px solid ${blue};
`;

const ReviewHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
`;

const ReviewRating = styled.div`
  display: flex;
  gap: 2px;
`;

const ReviewDate = styled.span`
  font-size: 12px;
  color: #666;
`;

const ReviewText = styled.p`
  color: #333;
  line-height: 1.5;
  margin: 0;
`;

const TripInfo = styled.div`
  margin-bottom: 12px;
  padding: 10px;
  background: #e8f4fd;
  border-radius: 8px;
  border: 1px solid #b3d9ff;
`;

const TripRoute = styled.div`
  font-weight: 600;
  color: ${blueDark};
  margin-bottom: 4px;
`;

const TripDates = styled.div`
  font-size: 14px;
  color: #666;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 2px dashed #ddd;
  margin: 20px 0;
`;

const EmptyStateIcon = styled.div`
  font-size: 48px;
  color: #ccc;
  margin-bottom: 16px;
`;

const EmptyStateTitle = styled.h3`
  color: ${blueDark};
  margin-bottom: 8px;
  font-size: 18px;
`;

const EmptyStateText = styled.p`
  color: #666;
  margin-bottom: 16px;
  line-height: 1.5;
`;

const EmptyStateSubtext = styled.small`
  color: #999;
  font-size: 14px;
`;

const LoadingState = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #666;
`;

const RatingDisplay = styled.div`
  margin-top: 5px;
  font-size: 14px;
  color: ${blueDark};
  font-weight: 500;
`;

const ReviewTrip = () => {
    const [activeTab, setActiveTab] = useState("submit");
    const [formData, setFormData] = useState({
        trip_id: "",
        rating: 0,
        review: "",
        origin: "",
        destination: "",
        start_date: "",
        end_date: ""
    });
    const [message, setMessage] = useState("");
    const [unreviewedTrips, setUnreviewedTrips] = useState([]);
    const [myReviews, setMyReviews] = useState([]);
    const [loading, setLoading] = useState(false);
    const [fetchingTrips, setFetchingTrips] = useState(false);
    const [hoverRating, setHoverRating] = useState(0);

    const user = JSON.parse(sessionStorage.getItem("user"));
    const token = sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");

    // Clear message when switching tabs
    useEffect(() => {
        setMessage(""); // Clear message on tab change
    }, [activeTab]);

    // Fetch unreviewed trips
    const fetchUnreviewedTrips = async () => {
        try {
            setFetchingTrips(true);
            const res = await fetch(`http://127.0.0.1:8000/api/user/viewunreviewedtrips/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    user_id: user.id
                }),
            });

            if (res.ok) {
                const data = await res.json();
                const currentDate = new Date();
                currentDate.setHours(0, 0, 0, 0);

                const completedTrips = data.trips.filter(trip => {
                    if (!trip.itinerary_data?.summary?.end_date) return false;
                    const tripEndDate = new Date(trip.itinerary_data.summary.end_date);
                    tripEndDate.setHours(0, 0, 0, 0);
                    return tripEndDate < currentDate;
                });

                setUnreviewedTrips(completedTrips);
            }
        } catch (err) {
            console.error("Error fetching unreviewed trips:", err);
        } finally {
            setFetchingTrips(false);
        }
    };

    // Fetch user's reviews
    const fetchMyReviews = async () => {
        try {
            setLoading(true);
            const res = await fetch(`http://127.0.0.1:8000/api/user/viewreviews/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    user_id: user.id
                }),
            });
            if (res.ok) {
                const data = await res.json();
                setMyReviews(data.reviews);
                console.log("Fetched reviews:", data.reviews);
            }
        } catch (err) {
            console.error("Error fetching reviews:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user && token) {
            fetchUnreviewedTrips();
            if (activeTab === "view") {
                fetchMyReviews();
            }
        }
    }, [activeTab]);

    const handleStarClick = (rating) => {
        setFormData(prev => ({ ...prev, rating }));
    };

    const handleStarHover = (rating) => {
        setHoverRating(rating);
    };

    const handleStarLeave = () => {
        setHoverRating(0);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        
        if (name === "trip_id" && value) {
            // Extract trip details when trip is selected
            const selectedTrip = unreviewedTrips.find(trip => trip._id === value);
            if (selectedTrip) {
                setFormData(prev => ({
                    ...prev,
                    trip_id: value,
                    origin: selectedTrip.itinerary_data?.route_info?.origin || "",
                    destination: selectedTrip.itinerary_data?.route_info?.destination || "",
                    start_date: selectedTrip.itinerary_data?.summary?.start_date || "",
                    end_date: selectedTrip.itinerary_data?.summary?.end_date || ""
                }));
            }
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!user || !token) {
            setMessage("You must be logged in to submit a review.");
            return;
        }

        if (!formData.trip_id || !formData.rating || !formData.review) {
            setMessage("Please select a trip, rating, and write a review.");
            return;
        }

        try {
            const res = await fetch("http://127.0.0.1:8000/api/user/review/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    user_id: user.id,
                    trip_id: formData.trip_id,
                    rating: formData.rating,
                    review: formData.review,
                    origin: formData.origin,
                    destination: formData.destination,
                    start_date: formData.start_date,
                    end_date: formData.end_date
                }),
            });

            if (res.ok) {
                setMessage("✅ Review submitted successfully!");
                setFormData({
                    trip_id: "",
                    rating: 0,
                    review: "",
                    origin: "",
                    destination: "",
                    start_date: "",
                    end_date: ""
                });
                setHoverRating(0);
                // Refresh unreviewed trips
                fetchUnreviewedTrips();
            } else {
                const errorData = await res.json();
                setMessage(`❌ Error: ${errorData.error || "Failed to submit review"}`);
            }
        } catch (err) {
            setMessage("❌ Network error. Please try again.");
        }
    };

    // Handle tab change with message clearing
    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setMessage(""); // Clear message immediately when tab changes
    };

    const renderStars = (rating, interactive = false) => {
        const stars = [];
        const displayRating = interactive ? (hoverRating || rating) : rating;
        
        for (let i = 1; i <= 5; i++) {
            const isFilled = displayRating >= i;
            const isHalfFilled = displayRating >= i - 0.5 && displayRating < i;
            
            stars.push(
                <StarContainer key={i}>
                    <Star 
                        className={
                            isFilled ? 'filled' : 
                            isHalfFilled ? 'half-filled' : ''
                        }
                    >
                        ★
                    </Star>
                    {interactive && (
                        <>
                            <HalfStarOverlay
                                onClick={() => handleStarClick(i - 0.5)}
                                onMouseEnter={() => handleStarHover(i - 0.5)}
                                onMouseLeave={handleStarLeave}
                            />
                            <FullStarOverlay
                                onClick={() => handleStarClick(i)}
                                onMouseEnter={() => handleStarHover(i)}
                                onMouseLeave={handleStarLeave}
                            />
                        </>
                    )}
                </StarContainer>
            );
        }
        
        return stars;
    };

    // Safe date formatting function that handles empty strings and ISO dates
    const formatDate = (dateString) => {
        if (!dateString || dateString === '') return 'N/A';
        
        try {
            const date = new Date(dateString);
            // Check if the date is valid
            if (isNaN(date.getTime())) return 'Invalid Date';
            return date.toLocaleDateString('en-GB');
        } catch (error) {
            console.error('Date formatting error:', error);
            return 'Invalid Date';
        }
    };

    const renderSubmitForm = () => {
        // Show loading state while fetching trips
        if (fetchingTrips) {
            return (
                <EmptyState>
                    <EmptyStateIcon>⏳</EmptyStateIcon>
                    <EmptyStateTitle>Loading your trips...</EmptyStateTitle>
                    <EmptyStateText>Please wait while we fetch your completed trips.</EmptyStateText>
                </EmptyState>
            );
        }

        // Show empty state if no trips available
        if (unreviewedTrips.length === 0) {
            return (
                <EmptyState>
                    <EmptyStateIcon>🧳</EmptyStateIcon>
                    <EmptyStateTitle>No Trips Available to Review</EmptyStateTitle>
                    <EmptyStateText>
                        You currently don't have any completed trips that can be reviewed.
                    </EmptyStateText>
                    <EmptyStateSubtext>
                        Complete a trip to be able to submit a review. Reviews can only be submitted after your trip end date has passed.
                    </EmptyStateSubtext>
                </EmptyState>
            );
        }

        return (
            <Form onSubmit={handleSubmit}>
                <FullWidth>
                    <Label>Select Trip to Review</Label>
                    <Select
                        name="trip_id"
                        value={formData.trip_id}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Select a trip...</option>
                        {unreviewedTrips.map((trip) => (
                            <option key={trip._id} value={trip._id}>
                                {trip.itinerary_data?.route_info?.origin || 'Unknown Origin'} → {trip.itinerary_data?.route_info?.destination || 'Unknown Destination'} - {formatDate(trip.itinerary_data?.summary?.start_date)} to {formatDate(trip.itinerary_data?.summary?.end_date)}
                            </option>
                        ))}
                    </Select>
                </FullWidth>

                {formData.trip_id && (
                    <FullWidth>
                        <TripInfo>
                            <TripRoute>
                                {formData.origin} → {formData.destination}
                            </TripRoute>
                            <TripDates>
                                {formatDate(formData.start_date)} to {formatDate(formData.end_date)}
                            </TripDates>
                        </TripInfo>
                    </FullWidth>
                )}

                <FullWidth>
                    <Label>Rating</Label>
                    <StarRating>
                        {renderStars(formData.rating, true)}
                    </StarRating>
                    {(formData.rating > 0 || hoverRating > 0) && (
                        <RatingDisplay>
                            {hoverRating || formData.rating} out of 5 stars
                        </RatingDisplay>
                    )}
                </FullWidth>

                <FullWidth>
                    <Label>Review</Label>
                    <TextArea
                        name="review"
                        value={formData.review}
                        onChange={handleChange}
                        placeholder="Write your review about the trip..."
                        required
                    />
                </FullWidth>

                <FullWidth>
                    <Button type="submit">Submit Review</Button>
                </FullWidth>
            </Form>
        );
    };

    const renderMyReviews = () => (
        <div>
            {loading ? (
                <LoadingState>
                    <p>Loading reviews...</p>
                </LoadingState>
            ) : myReviews.length === 0 ? (
                <EmptyState>
                    <EmptyStateIcon>📝</EmptyStateIcon>
                    <EmptyStateTitle>No Reviews Yet</EmptyStateTitle>
                    <EmptyStateText>
                        You haven't submitted any reviews yet.
                    </EmptyStateText>
                    <EmptyStateSubtext>
                        Your submitted reviews will appear here after you complete and review your trips.
                    </EmptyStateSubtext>
                </EmptyState>
            ) : (
                myReviews.map((review, index) => (
                    <ReviewCard key={index}>
                        <ReviewHeader>
                            <ReviewRating>
                                {renderStars(review.rating)}
                            </ReviewRating>
                            <ReviewDate>
                                {formatDate(review.created_at)}
                            </ReviewDate>
                        </ReviewHeader>
                        {(review.origin && review.destination) && (
                            <div style={{ marginBottom: '12px' }}>
                                <TripRoute>
                                    {review.origin} → {review.destination}
                                </TripRoute>
                                <TripDates>
                                    {formatDate(review.start_date)} to {formatDate(review.end_date)}
                                </TripDates>
                            </div>
                        )}
                        <ReviewText>{review.review}</ReviewText>
                    </ReviewCard>
                ))
            )}
        </div>
    );

    return (
        <UserLayout
            title="Trip Reviews"
            children={{
                content: (
                    <FormWrapper>
                        <TabContainer>
                            <Tab
                                active={activeTab === "submit"}
                                onClick={() => handleTabChange("submit")}
                            >
                                Submit Review
                            </Tab>
                            <Tab
                                active={activeTab === "view"}
                                onClick={() => handleTabChange("view")}
                            >
                                My Reviews
                            </Tab>
                        </TabContainer>

                        {activeTab === "submit" ? renderSubmitForm() : renderMyReviews()}

                        {message && (
                            <Message error={message.startsWith("❌")}>{message}</Message>
                        )}
                    </FormWrapper>
                ),
            }}
        />
    );
};

export default ReviewTrip;

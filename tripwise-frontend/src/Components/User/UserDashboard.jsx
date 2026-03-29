import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import UserLayout from "./UserLayout";
import UserDashboardContent from "./UserDashboardContent";

const UserDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    const token =
      sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");
    const user = JSON.parse(sessionStorage.getItem("user"));

    if (!token || !user) {
      navigate("/"); // redirect if no token
      return;
    }

    const fetchData = async () => {
      try {
        // Dashboard stats (POST, send user_id in JSON)
        const statsRes = await fetch(
          "http://127.0.0.1:8000/api/user/dashboard/",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ user_id: user.id }),
          }
        );

        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData);
        } else {
          console.error("Failed to fetch dashboard stats:", statsRes.status);
        }

        // Past trips (POST, send user_id in JSON)
        const tripsRes = await fetch(
          "http://127.0.0.1:8000/api/user/past-trips/",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ user_id: user.id }),
          }
        );

        if (tripsRes.ok) {
          const tripsData = await tripsRes.json();
          setTrips(tripsData);
        } else {
          console.error("Failed to fetch past trips:", tripsRes.status);
        }
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      }
    };

    fetchData();
  }, [navigate]);

  return (
    <UserLayout
      title="My Dashboard"
      children={{
        content: <UserDashboardContent stats={stats} trips={trips} />,
      }}
    />
  );
};

export default UserDashboard;

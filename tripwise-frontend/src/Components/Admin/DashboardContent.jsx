import React, { useEffect, useState } from "react";
import styled from "styled-components";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const blue = "#2563eb";
const blueDark = "#19317d";

const StatGrid = styled.div`
  display: flex;
  gap: 24px;
`;

const StatCard = styled.div`
  background: #fff;
  padding: 22px 28px;
  border-radius: 11px;
  flex: 1;
  box-shadow: 0 1px 8px 0 #bdd2f122;
`;

const StatLabel = styled.div`
  color: ${blueDark};
  font-weight: 600;
  font-size: 14px;
`;

const StatValue = styled.div`
  font-size: 31px;
  font-weight: 800;
  color: ${blue};
  margin-top: 7px;
`;

const LowerPanels = styled.div`
  display: flex;
  margin-top: 20px;
  gap: 20px;
`;

const DashboardContent = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token =
          sessionStorage.getItem("token") || sessionStorage.getItem("accessToken");

        if (!token) {
          console.warn("No token found in sessionStorage.");
          setLoading(false);
          return;
        }

        const res = await fetch("http://127.0.0.1:8000/api/admin/analytics/", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const data = await res.json();
        setAnalytics(data);
      } catch (err) {
        console.error("Error fetching analytics:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return <div>Loading dashboard...</div>;
  }

  if (!analytics) {
    return <div>Error loading analytics.</div>;
  }

  return (
    <>
      <StatGrid>
        <StatCard>
          <StatLabel>Total Users</StatLabel>
          <StatValue>{analytics.total_users}</StatValue>
        </StatCard>
        <StatCard>
          <StatLabel>Total Trips</StatLabel>
          <StatValue>{analytics.total_trips}</StatValue>
        </StatCard>
        <StatCard>
          <StatLabel>Trips Last 30 Days</StatLabel>
          <StatValue>{analytics.trips_last_30_days}</StatValue>
        </StatCard>
      </StatGrid>

      <LowerPanels>
        <StatCard style={{ flex: 2 }}>
          <StatLabel>Top Destinations</StatLabel>
          {analytics.top_destinations.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={analytics.top_destinations} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="destination" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="trips" fill={blue} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ marginTop: 20, color: "#777" }}>No destination data available</div>
          )}
        </StatCard>
      </LowerPanels>
    </>
  );
};

export default DashboardContent;

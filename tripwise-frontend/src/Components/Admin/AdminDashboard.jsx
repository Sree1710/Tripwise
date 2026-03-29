import React, { useEffect } from "react";
import AdminLayout from "./AdminLayout";
import DashboardContent from "./DashboardContent";
import { useNavigate } from "react-router-dom";

const AdminDashboard = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/"); // redirect if no token
    }
  }, [navigate]);

  return (
    <AdminLayout title="Admin Dashboard" children={{ content: <DashboardContent /> }} />
  );
};

export default AdminDashboard;

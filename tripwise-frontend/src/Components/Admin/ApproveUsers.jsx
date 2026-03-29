import React, { useEffect } from "react";
import AdminLayout from "./AdminLayout";
import ViewUsers from "./ViewUsers"; 
import { useNavigate } from "react-router-dom";

const ApproveUsers = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const token =
      sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/");
    }
  }, [navigate]);

  return (
    <AdminLayout
      title="View All Users"
      children={{ content: <ViewUsers /> }}
    />
  );
};

export default ApproveUsers;

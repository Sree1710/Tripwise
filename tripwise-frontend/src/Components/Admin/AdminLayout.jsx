import React from "react";
import styled from "styled-components";
import { Link, useNavigate } from "react-router-dom";
import { FiLogOut } from "react-icons/fi";
import logo from '../assets/tripwise-logo.png';

const blue = "#2563eb";
const blueDark = "#19317d";
const blueLight = "#eff6ff";

const Container = styled.div`
  display: flex;
  min-height: 100vh;
  background: ${blueLight};
  font-family: 'Montserrat', Arial, sans-serif;
`;

const Sidebar = styled.nav`
  background: #fff;
  width: 230px;
  border-top-right-radius: 18px;
  border-bottom-right-radius: 18px;
  margin: 18px 0 18px 18px;
  box-shadow: 1px 0 18px 0 #bdd2f14c;
  padding: 36px 16px;
  color: ${blueDark};
  display: flex;
  flex-direction: column;
  gap: 30px;
  /* Make the sidebar static/sticky in viewport */
  position: sticky;
  top: 0;
  height: calc(100vh - 36px); /* 100vh minus top+bottom margins */
  overflow-y: auto; /* only sidebar scrolls if its own content overflows */
`;

const SidebarHeader = styled.div`
  font-weight: 700;
  font-size: 25px;
  margin-bottom: 38px;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const LogoImg = styled.img`
  width: 32px;
  height: 32px;
  object-fit: contain;
`;

const NavLink = styled(Link)`
  font-size: 15px;
  color: ${blueDark};
  text-decoration: none;
  padding: 9px 0 9px 16px;
  border-radius: 7px;
  margin-bottom: 4px;
  display: block;
  font-weight: 500;
  &:hover,
  &.active {
    background: ${blueLight};
    color: ${blue};
    font-weight: 700;
  }
`;

const Spacer = styled.div`
  flex: 1;
`;

const ProfileBottom = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
`;

const ProfileImage = styled.img`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid ${blue};
`;

const ProfileName = styled.span`
  font-weight: 500;
  font-size: 14px;
  color: ${blueDark};
`;

const SignOutLink = styled.button`
  font-size: 15px;
  color: ${blueDark};
  background: none;
  border: none;
  text-align: left;
  padding: 9px 0 9px 16px;
  border-radius: 7px;
  margin-bottom: 4px;
  width: 100%;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  &:hover {
    background: ${blueLight};
    color: ${blue};
    font-weight: 700;
  }
`;

const Main = styled.main`
  flex: 1;
  padding: 38px;
  display: flex;
  flex-direction: column;
  gap: 24px;
   /* Make only Main scroll for content pages */
  min-width: 0;  /* allow flex child to shrink for overflow calculations */
  min-height: 0; /* crucial in flex layouts so the child can scroll */
  overflow-y: auto; 
  max-height: calc(100vh - 36px); /* align with sidebar height */
`;

const DashboardHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.h1`
  font-size: 31px;
  font-weight: 900;
  color: ${blueDark};
  margin: 0;
`;

const navLinks = [
  { label: "Dashboard", to: "/admindashboard" },
  { label: "View All Users", to: "/viewuser" },
  { label: "Manage Hidden Spots", to: "/managedestination" },
  { label: "View Hidden Spot Suggestions", to: "/viewdestination" },
  { label: "View Complaints", to: "/replyusercomplaint" },
  { label: "View User Reviews", to: "/adminviewreview" }
];


const AdminLayout = ({ title, children }) => {
  const navigate = useNavigate();
  return (
    <Container>
      <Sidebar>
        <SidebarHeader>
          <LogoImg src={logo} alt="TripWise Logo" />
          TripWise
        </SidebarHeader>

        {navLinks.map((link) => (
          <NavLink key={link.label} to={link.to}>{link.label}</NavLink>
        ))}

        <Spacer />
        <ProfileBottom>
          <ProfileImage
            src="https://www.svgrepo.com/show/535711/user.svg"
            alt="User Profile"
          />
          <ProfileName>Admin</ProfileName>
        </ProfileBottom>

        <SignOutLink
          onClick={() => {
            // 🚨 Clear tokens on logout
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("accessToken");
            sessionStorage.removeItem("refreshToken");

            navigate("/"); // redirect to homepage
          }}
        >
          <FiLogOut size={18} /> Sign Out
        </SignOutLink>
      </Sidebar>

      <Main>
        <DashboardHeader>
          <Title>{title}</Title>
          {children?.headerButtons && <div>{children.headerButtons}</div>}
        </DashboardHeader>

        {children?.content}
      </Main>
    </Container>
  );
};

export default AdminLayout;

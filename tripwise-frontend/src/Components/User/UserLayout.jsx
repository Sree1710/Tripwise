import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { Link, useNavigate } from "react-router-dom";
import { FiLogOut } from "react-icons/fi";
import logo from "../assets/tripwise-logo.png";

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


const navLinks = [
  { label: "Dashboard", to: "/userdashboard" },
  { label: "Generate Itinerary", to: "/generate" },
  { label: "View All Itineraries", to: "/viewitineraries" },
  { label: "Suggest Hidden Spots", to: "/suggestdestination" },
  { label: "File Complaint", to: "/complaint" },
  { label: "Review Trips", to: "/reviews" },
];



const UserLayout = ({ title, children }) => {
  const navigate = useNavigate();

  const [user, setUser] = useState({ first_name: "", last_name: "" });
  const [profilePic, setProfilePic] = useState(null);


  useEffect(() => {
    const token =
      sessionStorage.getItem("accessToken") || sessionStorage.getItem("token");
    const user = JSON.parse(sessionStorage.getItem("user"));

    if (!token || !user) {
      navigate("/"); // redirect if no token
      return;
    }
    const storedUser = sessionStorage.getItem("user");
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);

      // Fetch profile picture
      const token = sessionStorage.getItem("token") || sessionStorage.getItem("accessToken");
      fetch("http://127.0.0.1:8000/api/profile-picture/", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
        .then(res => {
          if (!res.ok) throw new Error("No profile picture found");
          return res.blob();
        })
        .then(blob => {
          const imageUrl = URL.createObjectURL(blob);
          setProfilePic(imageUrl);
        })
        .catch(err => {
          console.log("Profile picture fetch error:", err);
          setProfilePic(null); // fallback
        });
    }
  }, []);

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
        {/* Profile at the bottom */}
        {user && (
          <ProfileBottom>
            <ProfileImage
              src={profilePic || "https://www.svgrepo.com/show/535711/user.svg"}
              alt="User Profile"
            />
            <ProfileName>{user.first_name} {user.last_name}</ProfileName>
          </ProfileBottom>
        )}

        <SignOutLink
          onClick={() => {
            sessionStorage.clear();
            navigate("/");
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

export default UserLayout;

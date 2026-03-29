import React, { useEffect, useState } from "react";
import styled from "styled-components";

const blueDark = "#19317d";

const TableWrapper = styled.div`
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 8px rgba(0,0,0,0.05);
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
`;

const Th = styled.th`
  text-align: left;
  padding: 12px;
  background: #f8faff;
  color: ${blueDark};
  font-weight: 600;
`;

const Td = styled.td`
  padding: 12px;
  border-top: 1px solid #eee;
`;

// Default avatar if no profile image
const defaultAvatar =
  "https://via.placeholder.com/40?text=👤";

const ViewUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const token =
    sessionStorage.getItem("token") || sessionStorage.getItem("accessToken");

  // Fetch profile image securely with token
  const fetchProfileImage = async (userId) => {
    try {
      const res = await fetch(
        `http://127.0.0.1:8000/api/user/${userId}/profile-picture/`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) return null;
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    } catch (err) {
      console.error("Error fetching profile image:", err);
      return null;
    }
  };

  // Fetch all users and their images
  const fetchUsers = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/admin/users/", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) throw new Error("Failed to fetch users");
      const data = await res.json();

      // fetch images for each user
      const usersWithImages = await Promise.all(
        data.map(async (u) => {
          const imageUrl = await fetchProfileImage(u.id);
          return { ...u, profile_image_url: imageUrl };
        })
      );

      setUsers(usersWithImages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  if (loading) return <div>Loading users...</div>;

  return (
    <TableWrapper>
      <Table>
        <thead>
          <tr>
            <Th>ID</Th>
            <Th></Th>
            <Th>Name</Th>
            <Th>DOB</Th>
            <Th>Gender</Th>
            <Th>Contact Number</Th>
            <Th>Email</Th>
            <Th>Location</Th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <Td>{u.id}</Td>
              <Td>
                <img
                  src={u.profile_image_url || defaultAvatar}
                  alt="profile"
                  style={{ width: "40px", height: "40px", borderRadius: "50%" }}
                />
              </Td>
              <Td>
                {u.first_name} {u.last_name}
              </Td>
              <Td>{u.dob}</Td>
              <Td>{u.gender}</Td>
              <Td>{u.contact_number}</Td>
              <Td>{u.email}</Td>
              <Td>{u.location}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableWrapper>
  );
};

export default ViewUsers;

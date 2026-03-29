import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styled from "styled-components";
import Select from "react-select";

// Use your own Unsplash/travel background image if needed
const bgImage =
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80";

// Styled Components
const Container = styled.div`
  display: flex;
  align-items: stretch;
  min-height: 100vh;
  font-family: 'Inter', sans-serif;
`;

const Left = styled.div`
  flex: 1;
  position: relative;
  background: url(${bgImage}) center center/cover no-repeat;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  color: #fff;

  @media (max-width: 900px) {
    display: none;
  }
`;

const Overlay = styled.div`
  height: 100%;
  background: rgba(24, 24, 24, 0.45);
  width: 100%;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
`;

const LeftContent = styled.div`
  position: relative;
  z-index: 2;
  padding: 48px;
  margin-top: auto;

  h1 {
    font-size: 2.8rem;
    margin-bottom: 18px;
    font-weight: 700;
  }

  p {
    font-size: 1rem;
    line-height: 1.4;
    margin-bottom: 50px;
    max-width: 300px;
  }

  .bottom-links {
    margin-top: 24px;
    font-size: 0.95rem;

    a {
      color: #fff;
      margin-right: 15px;
      text-decoration: underline;
      font-weight: 500;
    }
  }
`;

const Right = styled.div`
  flex: 1;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const FormBox = styled.div`
  width: 100%;
  max-width: 376px;
  padding: 32px 0;
`;

const Title = styled.h2`
  font-weight: 700;
  font-size: 2rem;
  margin-bottom: 2px;
`;

const Subtitle = styled.p`
  font-size: 1.04rem;
  margin-bottom: 22px;
  color: #494949;
`;

const FormGroup = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 14px;
`;

const Input = styled.input`
  width: 100%;
  padding: 11px 12px;
  border: 1px solid #e1e1e1;
  border-radius: 8px;
  font-size: 1rem;
  margin-bottom: 10px;
`;

const ErrorText = styled.p`
  color: red;
  font-size: 0.85rem;
  margin: 4px 0 8px 4px;
`;

const Button = styled.button`
  width: 100%;
  background: #387cf8;
  color: #fff;
  font-size: 1.1rem;
  font-weight: 600;
  padding: 13px 0;
  border: none;
  border-radius: 8px;
  margin-bottom: 22px;
  cursor: pointer;
  transition: background 0.18s;

  &:hover {
    background: #295db6;
  }
`;

const SignInText = styled.div`
  text-align: center;
  margin-bottom: 16px;
  color: #494949;
  font-size: 1rem;

  a {
    color: #387cf8;
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
  }
`;

// Password toggle icon container (styled span)
const ShowPasswordIcon = styled.span`
  position: absolute;
  top: 12px;
  right: 14px;
  cursor: pointer;
  font-size: 1.2em;
  color: #767676;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
`;


// Gender options
const genderOptions = [
    { value: "Male", label: "Male" },
    { value: "Female", label: "Female" },
    { value: "Other", label: "Other" },
];

function GenderSelect({ form, setForm, setError }) {
    return (
        <div style={{ marginBottom: "10px" }}>
            <Select
                options={genderOptions}
                value={genderOptions.find((o) => o.value === form.gender)}
                onChange={(selected) => {
                    setForm((prev) => ({ ...prev, gender: selected.value }));
                    setError((prev) => ({ ...prev, gender: undefined })); // clear gender error
                }}
                placeholder="Gender"
                styles={{
                    control: (base, state) => ({
                        ...base,
                        borderRadius: "8px",
                        border: state.isFocused
                            ? "1px solid #000000ff"
                            : "1px solid #e1e1e1",
                        boxShadow: state.isFocused
                            ? "0 0 0 2px rgba(13, 13, 14, 1)"
                            : "none",
                        padding: "0",
                        fontSize: "1rem",
                        minHeight: "48px",
                    }),
                    option: (base, state) => ({
                        ...base,
                        padding: "10px 12px",
                        fontSize: "0.95rem",
                        backgroundColor: state.isFocused
                            ? "#f3f4f6"
                            : state.isSelected
                                ? "#387cf8"
                                : "#fff",
                        color: state.isSelected ? "#fff" : "#333",
                    }),
                }}
            />
        </div>
    );
}


// Main Component
const RegisterPage = () => {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        first_name: "",
        last_name: "",
        dob: "",
        gender: "",
        location: "",
        contact_number: "",
        email: "",
        password: "",
        confirmPassword: "",
        profile_image: null,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState({});
    const [success, setSuccess] = useState("");
    const fileInputRef = useRef(null);
    const timeoutRef = useRef(null);

    useEffect(() => {
        return () => {
            const timeoutId = timeoutRef.current; // copy value
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
        setError((prev) => ({ ...prev, [name]: undefined })); // clear errors while typing
    };


    const validateForm = () => {
        const newErrors = {};
        const { first_name, last_name, dob, gender, location, contact_number, email, password, confirmPassword, profile_image } = form;

        if (!first_name) newErrors.first_name = "First name is required";
        else if (!/^[A-Za-z]+$/.test(first_name)) newErrors.first_name = "First name should contain only letters";

        if (!last_name) newErrors.last_name = "Last name is required";
        else if (!/^[A-Za-z ]+$/.test(last_name)) newErrors.last_name = "Last name should contain only letters and spaces";

        if (!dob) newErrors.dob = "Date of birth is required";

        if (!gender) newErrors.gender = "Gender is required";

        if (!location) newErrors.location = "Location is required";

        if (!contact_number) newErrors.contact_number = "Contact number is required";
        else {
            let contact = contact_number.replace(/\s/g, ""); // remove spaces
            if (contact.startsWith("+91")) contact = contact.slice(3);
            else if (contact.startsWith("0")) contact = contact.slice(1);

            if (!/^\d{10}$/.test(contact)) newErrors.contact_number = "Contact number must be exactly 10 digits";
        }

        if (!email) {
            newErrors.email = "Email is required";
        } else {
            const emailRegex = /^[^\s@]+@([^\s@.]+\.)+[A-Za-z]{2,63}$/;
            if (!emailRegex.test(email)) {
                newErrors.email = "Invalid email address";
            }
        }

        if (!password) {
            newErrors.password = "Password is required";
        } else if (password.length < 8) {
            newErrors.password = "Password must be at least 8 characters long";
        } else if (!/[A-Za-z]/.test(password)) {
            newErrors.password = "Password must contain at least one letter";
        } else if (!/\d/.test(password)) {
            newErrors.password = "Password must contain at least one digit";
        } else if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
            newErrors.password = "Password must contain at least one special character";
        }

        if (!newErrors.password && password !== confirmPassword) {
            newErrors.confirmPassword = "Passwords do not match";
        }

        if (!profile_image) newErrors.profile_image = "Profile Picture is required";

        return newErrors;
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        setError({});
        setSuccess("");

        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setError(validationErrors);
            return;
        }

        try {
            const { confirmPassword, ...payload } = form; // remove confirmPassword
            const formData = new FormData();

            for (const key in payload) {
                if (payload[key] && key !== "profile_image") {
                    formData.append(key, payload[key]);
                }
            }

            if (form.profile_image) {
                formData.append("profile_image", form.profile_image);
            }

            const res = await fetch("http://127.0.0.1:8000/api/user/register/", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (res.ok) {
                setSuccess(data.message || "Registration successful!");
                setForm({
                    first_name: "",
                    last_name: "",
                    dob: "",
                    gender: "",
                    location: "",
                    contact_number: "",
                    email: "",
                    password: "",
                    confirmPassword: "",
                    profile_image: null,
                });
                if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                }
                const timeoutId = setTimeout(() => navigate("/userlogin"), 2000);
                timeoutRef.current = timeoutId;
            } else {
                setError({ api: data.error || "Registration failed." });
            }
        } catch (err) {
            setError({ api: "Something went wrong. Please try again." });
        }
    };

    const togglePassword = () => setShowPassword((prev) => !prev);
    const toggleConfirmPassword = () => setShowConfirmPassword((prev) => !prev);

    return (
        <Container>
            <Left>
                <Overlay />
                <LeftContent>
                    <h1>YOUR<br />NEXT ADVENTURE AWAITS!</h1>
                    <p>
                        Create an account to unlock exclusive deals, plan your dream escapes, and pick up where you left off. Whether it's mountains, beaches, or city lights
                    </p>
                </LeftContent>
            </Left>
            <Right>
                <FormBox>
                    <Title>Register Now!</Title>
                    <Subtitle>Register now to start your journey!</Subtitle>
                    <form onSubmit={handleSubmit} noValidate>
                        <FormGroup>
                            <div style={{ flex: 1 }}>
                                <Input
                                    type="text"
                                    name="first_name"
                                    placeholder="First Name"
                                    value={form.first_name}
                                    onChange={handleChange}
                                    required
                                />
                                {error.first_name && <ErrorText>{error.first_name}</ErrorText>}
                            </div>
                            <div style={{ flex: 1 }}>
                                <Input
                                    type="text"
                                    name="last_name"
                                    placeholder="Last Name"
                                    value={form.last_name}
                                    onChange={handleChange}
                                    required
                                />
                                {error.last_name && <ErrorText>{error.last_name}</ErrorText>}
                            </div>
                        </FormGroup>
                        <FormGroup>
                            <div style={{ flex: 1 }}>
                                <Input
                                    type="date"
                                    name="dob"
                                    placeholder="Date of Birth"
                                    value={form.dob}
                                    onChange={handleChange}
                                    required
                                    max={new Date().toISOString().split("T")[0]}
                                />
                                {error.dob && <ErrorText>{error.dob}</ErrorText>}
                            </div>
                            <div style={{ flex: 1 }}>
                                <GenderSelect form={form} setForm={setForm} setError={setError} />
                                {error.gender && <ErrorText>{error.gender}</ErrorText>}
                            </div>
                        </FormGroup>
                        <Input
                            type="text"
                            name="location"
                            placeholder="Location"
                            value={form.location}
                            onChange={handleChange}
                            required
                        />
                        {error.location && <ErrorText>{error.location}</ErrorText>}
                        <FormGroup>
                            <div style={{ flex: 1 }}>
                                <Input
                                    type="text"
                                    name="contact_number"
                                    placeholder="Contact Number"
                                    value={form.contact_number}
                                    onChange={handleChange}
                                    pattern="^\+?[0-9\s\-]{7,15}$"
                                    title="Enter a valid phone number"
                                    required
                                />
                                {error.contact_number && <ErrorText>{error.contact_number}</ErrorText>}
                            </div>
                            <div style={{ flex: 1 }}>
                                <Input
                                    type="email"
                                    name="email"
                                    placeholder="Email"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                />
                                {error.email && <ErrorText>{error.email}</ErrorText>}
                            </div>
                        </FormGroup>
                        <FormGroup>
                            <div style={{ flex: 1, position: "relative" }}>
                                <Input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Password"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                    style={{ marginBottom: "6px" }}
                                />
                                <ShowPasswordIcon
                                    onClick={togglePassword}
                                    title={showPassword ? "Hide Password" : "Show Password"}
                                    aria-label={showPassword ? "Hide Password" : "Show Password"}
                                >
                                    {showPassword ? (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <path
                                                d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <path
                                                d="M1 12C1 12 5 20 12 20C19 20 23 12 23 12"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <circle
                                                cx="12"
                                                cy="12"
                                                r="3"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                    ) : (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <path
                                                d="M2 2L22 22"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <path
                                                d="M6.71277 6.7226C3.66479 8.79527 2 12 2 12C2 12 5.63636 19 12 19C14.0503 19 15.8174 18.2734 17.2711 17.2884M11 5.05822C11.3254 5.02013 11.6588 5 12 5C18.3636 5 22 12 22 12C22 12 21.3082 13.3317 20 14.8335"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <path
                                                d="M14 14.2362C13.4692 14.7112 12.7684 15.0001 12 15.0001C10.3431 15.0001 9 13.657 9 12.0001C9 11.1764 9.33193 10.4303 9.86932 9.88818"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                    )}
                                </ShowPasswordIcon>
                                {error.password && <ErrorText>{error.password}</ErrorText>}
                            </div>
                            <div style={{ flex: 1, position: "relative", marginBottom: "10px" }}>
                                <Input
                                    type={showConfirmPassword ? "text" : "password"}
                                    name="confirmPassword"
                                    placeholder="Confirm Password"
                                    value={form.confirmPassword}
                                    onChange={handleChange}
                                    required
                                />
                                <ShowPasswordIcon
                                    onClick={toggleConfirmPassword}
                                    title={showConfirmPassword ? "Hide Password" : "Show Password"}
                                    aria-label={showConfirmPassword ? "Hide Password" : "Show Password"}
                                >
                                    {showConfirmPassword ? (
                                        // Same eye icon as above for consistency
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <path
                                                d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <path
                                                d="M1 12C1 12 5 20 12 20C19 20 23 12 23 12"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <circle
                                                cx="12"
                                                cy="12"
                                                r="3"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                    ) : (
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <path
                                                d="M2 2L22 22"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <path
                                                d="M6.71277 6.7226C3.66479 8.79527 2 12 2 12C2 12 5.63636 19 12 19C14.0503 19 15.8174 18.2734 17.2711 17.2884M11 5.05822C11.3254 5.02013 11.6588 5 12 5C18.3636 5 22 12 22 12C22 12 21.3082 13.3317 20 14.8335"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <path
                                                d="M14 14.2362C13.4692 14.7112 12.7684 15.0001 12 15.0001C10.3431 15.0001 9 13.657 9 12.0001C9 11.1764 9.33193 10.4303 9.86932 9.88818"
                                                stroke="#000"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                    )}
                                </ShowPasswordIcon>
                                {error.confirmPassword && <ErrorText>{error.confirmPassword}</ErrorText>}
                            </div>
                        </FormGroup>
                        <FormGroup>
                            <div style={{ flex: 1 }}>
                                <Input
                                    ref={fileInputRef}
                                    type="file"
                                    name="profile_image"
                                    accept="image/*"
                                    onChange={(e) => {
                                        const file = e.target.files[0];
                                        setForm((prev) => ({ ...prev, profile_image: file }));
                                        setError((prev) => ({ ...prev, profile_image: undefined })); // clear error when file is selected
                                    }}
                                />
                                {error.profile_image && <ErrorText>{error.profile_image}</ErrorText>}
                            </div>
                        </FormGroup>
                        {error.api && <ErrorText>{error.api}</ErrorText>}
                        {success && <p style={{ color: 'green', marginBottom: '10px' }}>{success}</p>}
                        <Button type="submit">Sign Up</Button>
                    </form>
                    <SignInText>
                        Already have an account? <Link to="/userlogin">Sign In</Link>
                    </SignInText>
                    <SignInText>
                        Want to go back? <Link to="/">Go To Homepage</Link>
                    </SignInText>
                </FormBox>
            </Right>
        </Container>
    );
};

export default RegisterPage;

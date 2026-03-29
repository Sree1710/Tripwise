import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './Components/HomePage';
import Resource404 from './Components/Resource404';
import UserSignIn from './Components/UserSignIn';
import UserSignUp from './Components/UserSignUp';
import './App.css';
import AdminDashboard from './Components/Admin/AdminDashboard';
import UserDashboard from './Components/User/UserDashboard';
import ApproveUsers from './Components/Admin/ApproveUsers';
import SuggestDestination from './Components/User/SuggestDestination';
import ComplaintsInbox from './Components/User/ComplaintsInbox';
import ReviewTrip from './Components/User/ReviewTrip';
import DestinationAdminView from './Components/Admin/DestinationAdminView';
import HiddenSpotsAdminView from './Components/Admin/HiddenSpotsAdminView';
import GenerateItinerary from './Components/User/GenerateItinerary';
import AdminComplaintsManagement from './Components/Admin/AdminComplaintsManagement';
import AdminTripReviews from './Components/Admin/AdminTripReviews';
import UserItinerariesView from './Components/User/UserItinerariesView';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/resource404" element={<Resource404 />} />
          <Route path="/userlogin" element={<UserSignIn />} />
          <Route path="/usersignup" element={<UserSignUp />} />

          {/* Admin */}
          <Route path="/admindashboard" element={<AdminDashboard />} />
          <Route path="/viewuser" element={<ApproveUsers />} />
          <Route path="/viewdestination" element={<DestinationAdminView />} />
          <Route path="/managedestination" element={<HiddenSpotsAdminView />} />
          <Route path="/replyusercomplaint" element={<AdminComplaintsManagement />} />
          <Route path="/adminviewreview" element={<AdminTripReviews />} />

          {/* User */}
          <Route path="/userdashboard" element={<UserDashboard />} />
          <Route path="/suggestdestination" element={<SuggestDestination />} />
          <Route path="/generate" element={<GenerateItinerary />} />
          <Route path="/complaint" element={<ComplaintsInbox />} />
          <Route path="/reviews" element={<ReviewTrip />} />
          <Route path="/viewitineraries" element={<UserItinerariesView />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;

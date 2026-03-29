import React, { useMemo } from "react";
import styled from "styled-components";

const blue = "#2563eb";
const blueDark = "#19317d";
const grayText = "#767676";

const StatGrid = styled.div`
  display: flex;
  gap: 24px;
`;

const StatCard = styled.div`
  background: #fff;
  padding: 22px 28px;
  border-radius: 12px;
  flex: 1;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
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
  margin-top: 24px;
  gap: 20px;
`;

const TripsCard = styled(StatCard)`
  flex: 2;
  display: flex;
  flex-direction: column;
`;

const TripsHeader = styled.div`
  font-weight: 600;
  font-size: 16px;
  margin-bottom: 12px;
  color: ${blueDark};
`;

const TripList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 320px;
  overflow-y: auto;
`;

const TripItem = styled.li`
  background: #f5f5f5;
  padding: 14px 18px;
  border-radius: 8px;
  margin-bottom: 12px;
  display: flex;
  flex-direction: column;
  transition: transform 0.2s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
`;

const TripRow = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
`;

const Label = styled.div`
  font-weight: 500;
  color: ${blueDark};
`;

const Value = styled.div`
  font-weight: 600;
  color: ${blue};
`;

const TripDate = styled.div`
  font-size: 13px;
  color: ${grayText};
`;

// Reminders
const ReminderCard = styled(StatCard)`
  flex: 1.2;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  background: #fff;
  padding: 24px;
`;

const ReminderHeader = styled.div`
  font-weight: 600;
  font-size: 16px;
  color: ${blueDark};
  margin-bottom: 12px;
`;

const ReminderItem = styled.div`
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 10px;
  font-size: 14px;
  color: ${blueDark};
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  transition: transform 0.2s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  }
`;

const ReminderText = styled.div`
  line-height: 1.3;
`;

/**
 * Safe local parsing for 'YYYY-MM-DD' and normalization
 * to avoid UTC parsing quirks and time-of-day noise.
 */
const parseLocalDate = (s) => {
  const [y, m, d] = String(s).split("-").map(Number);
  return new Date(y, m - 1, d);
}; // Avoid Date.parse('YYYY-MM-DD') which can be UTC-dependent. [web:65][web:62][web:24]

const toStartOfDay = (d) => {
  const dt = d instanceof Date ? new Date(d) : parseLocalDate(d);
  dt.setHours(0, 0, 0, 0);
  return dt;
}; // Normalize to local midnight for stable comparisons. [web:62][web:65][web:24]

/**
 * Status predicates
 */
const isUpcoming = (t) => {
  const today = toStartOfDay(new Date()).getTime();
  const start = toStartOfDay(t.start_date).getTime();
  return start > today;
}; // Future trips start after today. [web:66][web:77][web:72]

const isOngoing = (t) => {
  const today = toStartOfDay(new Date()).getTime();
  const start = toStartOfDay(t.start_date).getTime();
  const end = toStartOfDay(t.end_date).getTime();
  return start <= today && end >= today;
}; // Ongoing when today is within [start, end]. [web:66][web:70][web:72]

const UserDashboardContent = ({ stats, trips }) => {
  const { upcomingTrips, ongoingTrips, pastTrips } = useMemo(() => {
    if (!Array.isArray(trips) || trips.length === 0) {
      return { upcomingTrips: [], ongoingTrips: [], pastTrips: [] };
    }
    const upcoming = [];
    const ongoing = [];
    const past = [];
    for (const t of trips) {
      if (isOngoing(t)) ongoing.push(t);
      else if (isUpcoming(t)) upcoming.push(t);
      else past.push(t);
    }
    // Sort sections for UX
    upcoming.sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
    ongoing.sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
    past.sort((a, b) => new Date(b.end_date) - new Date(a.end_date));
    return { upcomingTrips: upcoming, ongoingTrips: ongoing, pastTrips: past };
  }, [trips]); // Derive and memoize filtered/sorted lists. [web:77][web:66][web:72]

  return (
    <>
      <StatGrid>
        <StatCard>
          <StatLabel>Total Trips</StatLabel>
          <StatValue>{stats ? stats.total_trips : "-"}</StatValue>
        </StatCard>
        <StatCard>
          <StatLabel>Average Budget</StatLabel>
          <StatValue>
            ₹{stats ? stats.average_budget.toFixed(2) : "-"}
          </StatValue>
        </StatCard>
        <StatCard>
          <StatLabel>Complaints Filed</StatLabel>
          <StatValue>{stats ? stats.complaints_filed : "-"}</StatValue>
        </StatCard>
      </StatGrid>

      <LowerPanels>
        <TripsCard>
          <TripsHeader>Ongoing Trips</TripsHeader>
          {ongoingTrips.length > 0 ? (
            <TripList>
              {ongoingTrips.map((t, idx) => (
                <TripItem key={`g-${idx}`}>
                  <TripRow>
                    <Label>Destination:</Label>
                    <Value>{t.destination}</Value>
                  </TripRow>
                  <TripRow>
                    <Label>Proposed Budget:</Label>
                    <Value>₹{t.budget}</Value>
                  </TripRow>
                  <TripRow>
                    <Label>Actual Cost:</Label>
                    <Value>₹{t.actual_cost}</Value>
                  </TripRow>
                  <TripDate>
                    {t.start_date} → {t.end_date}
                  </TripDate>
                </TripItem>
              ))}
            </TripList>
          ) : (
            <p style={{ color: grayText }}>No ongoing trips</p>
          )}

          <TripsHeader style={{ marginTop: 16 }}>Upcoming Trips</TripsHeader>
          {upcomingTrips.length > 0 ? (
            <TripList>
              {upcomingTrips.map((t, idx) => (
                <TripItem key={`u-${idx}`}>
                  <TripRow>
                    <Label>Destination:</Label>
                    <Value>{t.destination}</Value>
                  </TripRow>
                  <TripRow>
                    <Label>Proposed Budget:</Label>
                    <Value>₹{t.budget}</Value>
                  </TripRow>
                  <TripRow>
                    <Label>Actual Cost:</Label>
                    <Value>₹{t.actual_cost}</Value>
                  </TripRow>
                  <TripDate>
                    {t.start_date} → {t.end_date}
                  </TripDate>
                </TripItem>
              ))}
            </TripList>
          ) : (
            <p style={{ color: grayText }}>No upcoming trips</p>
          )}

          <TripsHeader style={{ marginTop: 16 }}>Past Trips</TripsHeader>
          {pastTrips.length > 0 ? (
            <TripList>
              {pastTrips.map((t, idx) => (
                <TripItem key={`p-${idx}`}>
                  <TripRow>
                    <Label>Destination:</Label>
                    <Value>{t.destination}</Value>
                  </TripRow>
                  <TripRow>
                    <Label>Proposed Budget:</Label>
                    <Value>₹{t.budget}</Value>
                  </TripRow>
                  <TripRow>
                    <Label>Actual Cost:</Label>
                    <Value>₹{t.actual_cost}</Value>
                  </TripRow>
                  <TripDate>
                    {t.start_date} → {t.end_date}
                  </TripDate>
                </TripItem>
              ))}
            </TripList>
          ) : (
            <p style={{ color: grayText }}>No past trips found</p>
          )}
        </TripsCard>

        <ReminderCard>
          <ReminderHeader>Reminders</ReminderHeader>
          <ReminderItem>
            <ReminderText>
              Pack for your next adventure! <br />
              <small style={{ color: "#8c8c8c" }}>
                Check your upcoming trips
              </small>
            </ReminderText>
          </ReminderItem>

          <ReminderItem>
            <ReminderText>
              Set your trip notifications to stay updated.
            </ReminderText>
          </ReminderItem>
        </ReminderCard>
      </LowerPanels>
    </>
  );
};

export default UserDashboardContent;

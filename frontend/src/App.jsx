import React, { useState } from 'react';
import RiderTripScheduleView from './member2/RiderTripScheduleView';
import AdminTripControlPanel from './member3/AdminTripControlPanel';

function App() {
  const [activeTab, setActiveTab] = useState('rider');

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <nav
        style={{
          background: '#0f172a',
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          color: '#fff'
        }}
      >
        <strong>CoU Bus Seat Allocation — Group 2 Module</strong>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => setActiveTab('rider')}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              background: activeTab === 'rider' ? '#0284c7' : '#334155',
              color: '#fff'
            }}
          >
            Rider Schedule View (Member 2)
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              background: activeTab === 'admin' ? '#0284c7' : '#334155',
              color: '#fff'
            }}
          >
            Transport Admin Panel (Member 3)
          </button>
        </div>
      </nav>

      {activeTab === 'rider' ? <RiderTripScheduleView /> : <AdminTripControlPanel />}
    </div>
  );
}

export default App;
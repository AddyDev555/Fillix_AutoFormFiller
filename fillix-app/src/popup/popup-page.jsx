import React, { useState, useEffect } from 'react'
import Sidebar from './components/sidebar'
import LoginSignup from './components/auth/LoginSignup';
import AutomationInputSection from './components/userFormInputs';
import ProfileInfo from './components/PageInfo';
import Navbar from './components/navbar';

export default function PopupPage() {
  const [isAuth, setIsAuth] = useState(false);

  useEffect(() => {
    try {
      const token = localStorage.getItem('fillix_token');
      if (token) setIsAuth(true);
    } catch { void 0; }
  }, []);

  const handleAuthSuccess = () => setIsAuth(true);

  const handleLogout = () => {
    try { localStorage.removeItem('fillix_token'); localStorage.removeItem('fillix_user'); } catch { void 0; }
    setIsAuth(false);
  }

  if (!isAuth) {
    return (
      <div className='min-h-screen w-screen'>
        <LoginSignup onAuthSuccess={handleAuthSuccess} />
      </div>
    )
  }

  return (
    <div>
      <div className='max-h-screen mb-4'>
        <Navbar handleLogout={handleLogout} />
        <AutomationInputSection />
      </div>
      <div>
        <ProfileInfo />
      </div>
    </div>
  )
}

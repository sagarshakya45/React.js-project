import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import DiscoverPage from '@/pages/DiscoverPage';
import ComparePage from '@/pages/ComparePage';
import FundingPage from '@/pages/FundingPage';
import DashboardDispatcher from '@/pages/DashboardDispatcher';
import FounderDashboard from '@/pages/FounderDashboard';
import InvestorDashboard from '@/pages/InvestorDashboard';
import AdminDashboard from '@/pages/AdminDashboard';
import MeetingsPage from '@/pages/MeetingsPage';
import MessagesPage from '@/pages/MessagesPage';
import PitchDecksPage from '@/pages/PitchDecksPage';
import ProfilePage from '@/pages/ProfilePage';
import VerificationQueuePage from '@/pages/VerificationQueuePage';

function ScrollHandler() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.replace('#', ''));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollHandler />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/funding" element={<FundingPage />} />
        <Route path="/dashboard" element={<DashboardDispatcher />} />
        <Route path="/dashboard/founder" element={<FounderDashboard />} />
        <Route path="/dashboard/investor" element={<InvestorDashboard />} />
        <Route path="/dashboard/admin" element={<AdminDashboard />} />
        <Route path="/meetings" element={<MeetingsPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/pitch-decks" element={<PitchDecksPage />} />
        <Route path="/verifications" element={<VerificationQueuePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

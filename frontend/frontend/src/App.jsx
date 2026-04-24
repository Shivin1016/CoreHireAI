import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Header from './components/Header';
import JobList from './components/JobList';
import MyApplications from './components/MyApplications';
import AllApplications from './components/AllApplications';
import TakeOirTest from './components/TakeOirTest';
import OirCreatePage from './components/OirCreatePage';
import TakeCodingTest from './components/TakeCodingTest';
import CodingCreatePage from './components/CodingCreatePage';
import MobileProctor from './components/MobileProctor';
import ProtectedRoute from './components/ProtectedRoute';

import UserLayout from './components/user/UserLayout';
import UserOverview from './components/user/UserOverview';
import UserProfile from './components/user/UserProfile';
import UserApplications from './components/user/UserApplications';
import InterviewSession from './components/user/InterviewSession';

import AdminLayout from './components/admin/AdminLayout';
import AdminOverview from './components/admin/AdminOverview';
import AtsChecker from './components/admin/AtsChecker';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen flex flex-col font-sans text-gray-900 bg-slate-50">
          <Header />
          
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={
                <>
                  {/* Hero Section - only on home */}
                  <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 text-center">
                      <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
                        Find Your Dream Job
                      </h1>
                      <p className="text-lg md:text-xl text-blue-100 max-w-2xl mx-auto mb-8">
                        Connect with top companies and take the next step in your career journey.
                      </p>
                      <div className="max-w-xl mx-auto bg-white rounded-full p-2 flex shadow-lg">
                        <input 
                          type="text" 
                          placeholder="Search jobs, companies, or skills..." 
                          className="flex-grow px-4 outline-none text-gray-800 bg-transparent"
                        />
                        <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full font-medium transition-colors">
                          Search
                        </button>
                      </div>
                    </div>
                  </div>
                  <JobList />
                </>
              } />
              
              {/* User Panel Routes */}
              <Route path="/user" element={
                <ProtectedRoute allowedRole="candidate">
                  <UserLayout />
                </ProtectedRoute>
              }>
                <Route path="dashboard" element={<UserOverview />} />
                <Route path="applications" element={<UserApplications />} />
                <Route path="profile" element={<UserProfile />} />
                <Route path="interview/:applicationId" element={<InterviewSession />} />
              </Route>
              
              <Route path="/my-applications" element={<Navigate to="/user/applications" replace />} />
              
              {/* Admin Panel Routes */}
              <Route path="/admin" element={
                <ProtectedRoute allowedRole="admin">
                  <AdminLayout />
                </ProtectedRoute>
              }>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminOverview />} />
                <Route path="applications" element={<AllApplications />} />
                <Route path="ats" element={<AtsChecker />} />
                <Route path="oir/create" element={<OirCreatePage />} />
                <Route path="coding/create" element={<CodingCreatePage />} />
              </Route>
              
              <Route path="/oir-test/:testId" element={
                <ProtectedRoute allowedRole="candidate">
                  <TakeOirTest />
                </ProtectedRoute>
              } />
              <Route path="/coding-round/:problemId" element={
                <ProtectedRoute allowedRole="candidate">
                  <TakeCodingTest />
                </ProtectedRoute>
              } />
              <Route path="/proctor/mobile/:sessionId" element={<MobileProctor />} />
            </Routes>
          </main>
          
          {/* Simple Footer */}
          <footer className="bg-white border-t border-gray-200 mt-12 py-8">
            <div className="max-w-7xl mx-auto px-4 text-center text-gray-500 text-sm">
              &copy; {new Date().getFullYear()} HireStop. All rights reserved.
            </div>
          </footer>
        </div>
      </Router>
    </QueryClientProvider>
  );
}

export default App;

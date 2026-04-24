import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { applicationsApi } from '../../api/applications';
import { FileText, Clock, CheckCircle, AlertCircle } from 'lucide-react';

const UserOverview = () => {
  const { data: applications, isLoading, error } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationsApi.getMyApplications,
  });

  if (isLoading) return <div className="animate-pulse">Loading dashboard...</div>;
  if (error) return <div className="text-red-500">Error loading data.</div>;

  const totalApps = applications?.length || 0;
  const pendingApps = applications?.filter(a => a.status === 'pending').length || 0;
  const shortlistedApps = applications?.filter(a => a.status === 'shortlisted').length || 0;
  
  // Pending actions (e.g. tests assigned but no results yet)
  const pendingOir = applications?.filter(a => a.assigned_test_id && (!a.oir_results || a.oir_results.length === 0));
  const pendingCoding = applications?.filter(a => a.assigned_coding_id && (!a.coding_submissions || a.coding_submissions.length === 0));
  const actionRequired = (pendingOir?.length || 0) + (pendingCoding?.length || 0);

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-3xl font-black text-gray-800 mb-2">Welcome Back! 👋</h1>
      <p className="text-gray-500 mb-8 font-medium">Here's what's happening with your job applications today.</p>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4">
            <FileText size={24} />
          </div>
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">Total</p>
          <p className="text-3xl font-black text-gray-800">{totalApps}</p>
        </div>
        
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-yellow-50 text-yellow-600 rounded-xl flex items-center justify-center mb-4">
            <Clock size={24} />
          </div>
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">In Review</p>
          <p className="text-3xl font-black text-gray-800">{pendingApps}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center mb-4">
            <CheckCircle size={24} />
          </div>
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">Shortlisted</p>
          <p className="text-3xl font-black text-gray-800">{shortlistedApps}</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-rose-600 rounded-2xl p-6 text-white shadow-lg shadow-red-200">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4">
            <AlertCircle size={24} className="text-white" />
          </div>
          <p className="text-sm font-bold text-red-100 uppercase tracking-widest mb-1">Action Req</p>
          <p className="text-3xl font-black text-white">{actionRequired}</p>
        </div>
      </div>

      {/* Action Required Section */}
      {actionRequired > 0 && (
        <div className="mb-10">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Pending Assessments</h2>
          <div className="grid gap-4">
            {pendingOir?.map(app => (
              <div key={`oir-${app.id}`} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-800">OIR Assessment Pending</h4>
                  <p className="text-sm text-gray-500">For Application #{app.id}</p>
                </div>
                <Link to="/user/applications" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl font-bold transition-colors">
                  Take Test
                </Link>
              </div>
            ))}
            {pendingCoding?.map(app => (
              <div key={`coding-${app.id}`} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-800">Coding Assessment Pending</h4>
                  <p className="text-sm text-gray-500">For Application #{app.id}</p>
                </div>
                <Link to="/user/applications" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl font-bold transition-colors">
                  Start Coding
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Recent Applications Quick View */}
      {totalApps > 0 ? (
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4">Recent Applications</h2>
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            {applications?.slice(0, 3).map((app, idx) => (
              <div key={app.id} className={`p-5 flex items-center justify-between ${idx !== 0 ? 'border-t border-gray-100' : ''}`}>
                <div>
                  <h4 className="font-bold text-gray-800">Application #{app.id}</h4>
                  <p className="text-xs text-gray-500">Applied on {new Date(app.created_at).toLocaleDateString()}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                  app.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                  app.status === 'shortlisted' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                }`}>
                  {app.status}
                </span>
              </div>
            ))}
            <div className="p-3 bg-gray-50 border-t border-gray-100 text-center">
              <Link to="/user/applications" className="text-sm font-bold text-blue-600 hover:text-blue-700">
                View All Applications
              </Link>
            </div>
          </div>
          
          <div className="mt-10 bg-blue-600 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl font-black mb-2">Want to explore more?</h3>
              <p className="text-blue-100 opacity-90">There are dozens of other opportunities waiting for you.</p>
            </div>
            <Link to="/" className="bg-white text-blue-600 px-8 py-3 rounded-2xl font-black shadow-lg hover:bg-blue-50 transition-colors whitespace-nowrap">
              BROWSE JOBS
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm">
          <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <FileText size={32} />
          </div>
          <h3 className="text-2xl font-black text-gray-800 mb-2">No applications yet</h3>
          <p className="text-gray-500 mb-8 max-w-sm mx-auto">Start your journey today by applying to jobs that match your skills.</p>
          <Link to="/" className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-black shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all inline-block">
            FIND YOUR FIRST JOB
          </Link>
        </div>
      )}
    </div>
  );
};

export default UserOverview;

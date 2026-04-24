import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { applicationsApi } from '../api/applications';
import { BrainCircuit, ChevronRight, CheckCircle, Code2, Cpu } from 'lucide-react';

const MyApplications = () => {
  const navigate = useNavigate();

  const { data: applications, isLoading: appsLoading, error: appsError } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationsApi.getMyApplications,
  });

  const { data: oirTests } = useQuery({
    queryKey: ['oirTests'],
    queryFn: async () => {
      const response = await axios.get('http://127.0.0.1:8000/oir/tests', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    }
  });

  const { data: codingProblems } = useQuery({
    queryKey: ['codingProblems'],
    queryFn: async () => {
      const response = await axios.get('http://127.0.0.1:8000/coding/problems', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    }
  });

  if (appsLoading) return <div className="text-center py-10">Loading your applications...</div>;
  if (appsError) return <div className="text-center py-10 text-red-500">Error loading applications</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold mb-6">My Applications</h2>
      
      {/* Assessment Rounds Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* OIR Tests */}
        {applications?.filter(app => app.assigned_test_id).map(app => {
            const test = oirTests?.find(t => t.id === app.assigned_test_id);
            if (!test) return null;
            const isAttempted = app.oir_results && app.oir_results.length > 0;
            return (
            <div key={`oir-${app.id}`} className={`rounded-3xl p-6 text-white shadow-xl ${isAttempted ? 'bg-slate-400' : 'bg-gradient-to-br from-blue-600 to-blue-700'}`}>
                <div className="flex items-center gap-3 mb-4">
                <BrainCircuit size={24} className={isAttempted ? 'text-gray-200' : 'text-blue-200'} />
                <h3 className="font-bold">OIR Round</h3>
                </div>
                <div className="mb-6">
                    <p className="text-lg font-black">{test.test_name}</p>
                    <p className="text-xs text-blue-100 opacity-80">{isAttempted ? 'Round Completed' : 'Status: Pending'}</p>
                </div>
                {!isAttempted ? (
                <button onClick={() => navigate(`/oir-test/${test.id}`)} className="flex items-center justify-between w-full bg-white/10 hover:bg-white/20 p-3 rounded-xl transition-all group">
                    <span className="text-sm font-bold">Start Assessment</span>
                    <ChevronRight size={18} />
                </button>
                ) : (
                <div className="flex items-center justify-center w-full bg-black/10 p-3 rounded-xl gap-2 text-xs font-bold">
                    <CheckCircle size={16} /> COMPLETED
                </div>
                )}
            </div>
            );
        })}

        {/* Coding Round */}
        {applications?.filter(app => app.assigned_coding_id).map(app => {
            const prob = codingProblems?.find(p => p.id === app.assigned_coding_id);
            if (!prob) return null;
            const isAttempted = app.coding_submissions && app.coding_submissions.length > 0;
            return (
            <div key={`coding-${app.id}`} className={`rounded-3xl p-6 text-white shadow-xl ${isAttempted ? 'bg-slate-400' : 'bg-gradient-to-br from-indigo-600 to-indigo-700'}`}>
                <div className="flex items-center gap-3 mb-4">
                <Code2 size={24} className={isAttempted ? 'text-indigo-200' : 'text-indigo-200'} />
                <h3 className="font-bold">Coding Round</h3>
                </div>
                <div className="mb-6">
                    <p className="text-lg font-black">{prob.title}</p>
                    <p className="text-xs text-indigo-100 opacity-80">{isAttempted ? 'Round Completed' : 'Status: Pending'}</p>
                </div>
                {!isAttempted ? (
                <button onClick={() => navigate(`/coding-round/${prob.id}`)} className="flex items-center justify-between w-full bg-white/10 hover:bg-white/20 p-3 rounded-xl transition-all group">
                    <span className="text-sm font-bold">Start Coding Round</span>
                    <ChevronRight size={18} />
                </button>
                ) : (
                <div className="flex items-center justify-center w-full bg-black/10 p-3 rounded-xl gap-2 text-xs font-bold">
                    <CheckCircle size={16} /> COMPLETED
                </div>
                )}
            </div>
            );
        })}
      </div>

      <h3 className="text-lg font-bold mb-4 text-gray-700">Application Status</h3>
      {applications?.length === 0 ? (
        <p className="text-gray-500">You haven't applied to any jobs yet.</p>
      ) : (
        <div className="grid gap-4">
          {applications?.map((app) => (
            <div key={app.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Job ID: {app.job_id}</p>
                  <h4 className="text-lg font-bold text-gray-800">Application #{app.id}</h4>
                </div>
                <span className={`px-4 py-1 rounded-full text-xs font-bold uppercase ${
                  app.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                  app.status === 'shortlisted' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                }`}>
                  {app.status}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                <p>Applied: {new Date(app.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyApplications;

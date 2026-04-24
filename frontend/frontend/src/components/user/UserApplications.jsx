import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { applicationsApi } from '../../api/applications';
import { BrainCircuit, ChevronRight, CheckCircle, Code2, Play, Shield } from 'lucide-react';

const UserApplications = () => {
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

  if (appsLoading) return <div className="animate-pulse">Loading applications...</div>;
  if (appsError) return <div className="text-red-500">Error loading applications</div>;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-3xl font-black text-gray-800 mb-2">My Applications</h1>
      <p className="text-gray-500 mb-10 font-medium">Manage your job applications and take pending assessments.</p>
      
      {/* Assessment Rounds Row */}
      <h2 className="text-xl font-bold mb-4 text-gray-800">Your Active Assessments</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        {/* OIR Tests */}
        {applications?.filter(app => app.assigned_test_id).map(app => {
            const test = oirTests?.find(t => t.id === app.assigned_test_id);
            if (!test) return null;
            const isAttempted = app.oir_results && app.oir_results.length > 0;
            const isLocked = app.status === 'pending';
            
            return (
            <div key={`oir-${app.id}`} className={`rounded-3xl p-8 text-white shadow-xl relative overflow-hidden transition-all duration-300 ${isAttempted ? 'bg-slate-700' : isLocked ? 'bg-slate-200' : 'bg-gradient-to-br from-blue-600 to-indigo-700'}`}>
                {/* Background decoration */}
                {!isLocked && <div className="absolute -right-6 -top-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>}
                
                <div className="flex items-center gap-3 mb-6 relative z-10">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center backdrop-blur-md ${isLocked ? 'bg-slate-300' : 'bg-white/20'}`}>
                    <BrainCircuit size={24} className={isLocked ? 'text-slate-400' : 'text-white'} />
                  </div>
                  <div>
                    <h3 className={`font-black tracking-widest text-[10px] uppercase ${isLocked ? 'text-slate-400' : 'text-blue-100'}`}>Round 1</h3>
                    <p className={`font-bold text-lg ${isLocked ? 'text-slate-500' : 'text-white'}`}>OIR Assessment</p>
                  </div>
                </div>
                
                <div className="mb-8 relative z-10">
                    <p className={`text-2xl font-black mb-1 ${isLocked ? 'text-slate-500' : 'text-white'}`}>{test.test_name}</p>
                    <p className={`text-sm ${isLocked ? 'text-slate-400' : 'text-blue-100 opacity-90'}`}>
                      {isLocked ? 'Resume is currently under review.' : 
                       isAttempted ? 'You have completed this round.' : 'This assessment is pending your action.'}
                    </p>
                </div>
                
                <div className="relative z-10">
                  {isLocked ? (
                    <div className="flex items-center justify-center w-full bg-slate-300/50 px-6 py-4 rounded-2xl gap-2 text-[10px] font-black tracking-widest text-slate-500 border border-slate-300">
                       LOCKED UNTIL RESUME APPROVAL
                    </div>
                  ) : !isAttempted ? (
                    <button onClick={() => navigate(`/oir-test/${test.id}`)} className="flex items-center justify-between w-full bg-white text-blue-600 hover:bg-blue-50 px-6 py-4 rounded-2xl transition-all group shadow-lg">
                        <span className="font-black text-sm">START ASSESSMENT</span>
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                          <Play size={14} className="ml-1" />
                        </div>
                    </button>
                  ) : (
                    <div className="flex items-center justify-center w-full bg-black/20 px-6 py-4 rounded-2xl gap-2 text-sm font-black tracking-widest border border-white/10 backdrop-blur-sm">
                        <CheckCircle size={18} className="text-green-400" /> COMPLETED
                    </div>
                  )}
                </div>
            </div>
            );
        })}

        {/* Coding Round */}
        {applications?.filter(app => app.assigned_coding_id).map(app => {
            const prob = codingProblems?.find(p => p.id === app.assigned_coding_id);
            if (!prob) return null;
            const isAttempted = app.coding_submissions && app.coding_submissions.length > 0;
            const isLocked = app.status === 'pending';
            
            return (
            <div key={`coding-${app.id}`} className={`rounded-3xl p-8 text-white shadow-xl relative overflow-hidden transition-all duration-300 ${isAttempted ? 'bg-slate-700' : isLocked ? 'bg-slate-200' : 'bg-gradient-to-br from-indigo-800 to-purple-900'}`}>
                {/* Background decoration */}
                {!isLocked && <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>}
                
                <div className="flex items-center gap-3 mb-6 relative z-10">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center backdrop-blur-md ${isLocked ? 'bg-slate-300' : 'bg-white/20'}`}>
                    <Code2 size={24} className={isLocked ? 'text-slate-400' : 'text-white'} />
                  </div>
                  <div>
                    <h3 className={`font-black tracking-widest text-[10px] uppercase ${isLocked ? 'text-slate-400' : 'text-indigo-200'}`}>Round 2</h3>
                    <p className={`font-bold text-lg ${isLocked ? 'text-slate-500' : 'text-white'}`}>Coding Challenge</p>
                  </div>
                </div>
                
                <div className="mb-8 relative z-10">
                    <p className={`text-2xl font-black mb-1 ${isLocked ? 'text-slate-500' : 'text-white'}`}>{prob.title}</p>
                    <p className={`text-sm ${isLocked ? 'text-slate-400' : 'text-indigo-200 opacity-90'}`}>
                      {isLocked ? 'Resume is currently under review.' : 
                       isAttempted ? 'You have completed this round.' : 'This challenge is pending your action.'}
                    </p>
                </div>
                
                <div className="relative z-10">
                  {isLocked ? (
                    <div className="flex items-center justify-center w-full bg-slate-300/50 px-6 py-4 rounded-2xl gap-2 text-[10px] font-black tracking-widest text-slate-500 border border-slate-300">
                       LOCKED UNTIL RESUME APPROVAL
                    </div>
                  ) : !isAttempted ? (
                    <button onClick={() => navigate(`/coding-round/${prob.id}`)} className="flex items-center justify-between w-full bg-white text-indigo-800 hover:bg-indigo-50 px-6 py-4 rounded-2xl transition-all group shadow-lg">
                        <span className="font-black text-sm">START CHALLENGE</span>
                        <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center group-hover:bg-indigo-200 transition-colors">
                          <Play size={14} className="ml-1" />
                        </div>
                    </button>
                  ) : (
                    <div className="flex items-center justify-center w-full bg-black/20 px-6 py-4 rounded-2xl gap-2 text-sm font-black tracking-widest border border-white/10 backdrop-blur-sm">
                        <CheckCircle size={18} className="text-green-400" /> COMPLETED
                    </div>
                  )}
                </div>
            </div>
            );
        })}

        {/* Interview Round */}
        {applications?.filter(app => app.status === 'shortlisted' || app.interview_status !== 'not_scheduled').map(app => {
            const isCompleted = app.interview_status === 'completed';
            const isLocked = app.status !== 'shortlisted' && app.interview_status === 'not_scheduled';
            
            return (
            <div key={`interview-${app.id}`} className={`rounded-3xl p-8 text-white shadow-xl relative overflow-hidden transition-all duration-300 ${isCompleted ? 'bg-slate-700' : isLocked ? 'bg-slate-200' : 'bg-gradient-to-br from-green-600 to-teal-700'}`}>
                {/* Background decoration */}
                {!isLocked && <div className="absolute -right-6 -top-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>}
                
                <div className="flex items-center gap-3 mb-6 relative z-10">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center backdrop-blur-md ${isLocked ? 'bg-slate-300' : 'bg-white/20'}`}>
                    <Shield size={24} className={isLocked ? 'text-slate-400' : 'text-white'} />
                  </div>
                  <div>
                    <h3 className={`font-black tracking-widest text-[10px] uppercase ${isLocked ? 'text-slate-400' : 'text-green-100'}`}>Round 3</h3>
                    <p className={`font-bold text-lg ${isLocked ? 'text-slate-500' : 'text-white'}`}>AI Interview</p>
                  </div>
                </div>
                
                <div className="mb-8 relative z-10">
                    <p className={`text-2xl font-black mb-1 ${isLocked ? 'text-slate-500' : 'text-white'}`}>Live SSB Session</p>
                    <p className={`text-sm ${isLocked ? 'text-slate-400' : 'text-green-100 opacity-90'}`}>
                      {isLocked ? 'Previous rounds are currently under review.' : 
                       isCompleted ? 'You have completed this round.' : 'You have been invited for a live interview!'}
                    </p>
                </div>
                
                <div className="relative z-10">
                  {isLocked ? (
                    <div className="flex items-center justify-center w-full bg-slate-300/50 px-6 py-4 rounded-2xl gap-2 text-[10px] font-black tracking-widest text-slate-500 border border-slate-300">
                       LOCKED UNTIL SHORTLIST
                    </div>
                  ) : !isCompleted ? (
                    <button onClick={() => navigate(`/user/interview/${app.id}`)} className="flex items-center justify-between w-full bg-white text-green-700 hover:bg-green-50 px-6 py-4 rounded-2xl transition-all group shadow-lg">
                        <span className="font-black text-sm">JOIN INTERVIEW</span>
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center group-hover:bg-green-200 transition-colors">
                          <Play size={14} className="ml-1" />
                        </div>
                    </button>
                  ) : (
                    <div className="flex items-center justify-center w-full bg-black/20 px-6 py-4 rounded-2xl gap-2 text-sm font-black tracking-widest border border-white/10 backdrop-blur-sm">
                        <CheckCircle size={18} className="text-green-400" /> COMPLETED
                    </div>
                  )}
                </div>
            </div>
            );
        })}
      </div>

      <h2 className="text-xl font-bold mb-4 text-gray-800">Application History</h2>
      {applications?.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-gray-100 shadow-sm">
          <p className="text-gray-500 font-medium">You haven't applied to any jobs yet.</p>
          <button onClick={() => navigate('/')} className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-blue-700">Browse Jobs</button>
        </div>
      ) : (
        <div className="grid gap-4">
          {applications?.map((app) => (
            <div key={app.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Application #{app.id} • Job ID: {app.job_id}</p>
                <h4 className="text-lg font-bold text-gray-800 mb-2">Applied on {new Date(app.created_at).toLocaleDateString()}</h4>
                <p className="text-sm text-gray-500 line-clamp-1">{app.cover_letter}</p>
              </div>
              <div className="flex flex-col items-end gap-3 shrink-0">
                <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                  app.status === 'pending' ? 'bg-orange-100 text-orange-700' : 
                  app.status === 'test_assigned' ? 'bg-blue-100 text-blue-700' :
                  app.status === 'test_completed' ? 'bg-indigo-100 text-indigo-700' :
                  app.status === 'shortlisted' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'
                }`}>
                  {app.status.replace('_', ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserApplications;

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { applicationsApi } from '../api/applications';
import axios from 'axios';

const STATUS_OPTIONS = ['pending', 'test_assigned', 'test_completed', 'shortlisted', 'rejected', 'hired'];

const AllApplications = () => {
  const queryClient = useQueryClient();
  const [editingApp, setEditingApp] = useState(null);
  const [tempStatus, setTempStatus] = useState('');
  const [tempDate, setTempDate] = useState('');
  const [tempRemarks, setTempRemarks] = useState('');
  const [tempTestId, setTempTestId] = useState('');
  const [tempCodingId, setTempCodingId] = useState('');
  const [atsAnalysis, setAtsAnalysis] = useState({});
  const [isAnalyzing, setIsAnalyzing] = useState({});

  const { data: applications, isLoading, error } = useQuery({
    queryKey: ['allApplications'],
    queryFn: () => applicationsApi.getAllApplications(),
  });

  const { data: jobs } = useQuery({
    queryKey: ['allJobs'],
    queryFn: async () => {
      const response = await fetch('http://localhost:8000/jobs/', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.json();
    }
  });

  const { data: oirTests } = useQuery({
    queryKey: ['oirTests'],
    queryFn: async () => {
      const response = await fetch('http://127.0.0.1:8000/oir/tests', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.json();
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

  const handleAtsRun = async (app) => {
    const jobId = app.job_id;
    const job = jobs?.find(j => j.id === jobId);
    
    if (!job) {
      alert("Job details not found for analysis");
      return;
    }

    setIsAnalyzing(prev => ({ ...prev, [app.id]: true }));
    try {
      const response = await axios.post('http://localhost:8000/ats/score', {
        resume_text: app.cover_letter || "Candidate resume text placeholder",
        jd_text: job.description
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      setAtsAnalysis(prev => ({ ...prev, [app.id]: response.data }));
    } catch (err) {
      console.error(err);
      alert("ATS Analysis failed");
    } finally {
      setIsAnalyzing(prev => ({ ...prev, [app.id]: false }));
    }
  };

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => applicationsApi.updateApplication(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allApplications'] });
      setEditingApp(null);
    },
  });

  const handleEditClick = (app) => {
    setEditingApp(app.id);
    setTempStatus(app.status);
    setTempDate(app.next_stage_date ? app.next_stage_date.split('T')[0] : '');
    setTempRemarks(app.remarks || '');
    setTempTestId(app.assigned_test_id || '');
    setTempCodingId(app.assigned_coding_id || '');
  };

  const handleQuickUpdate = (id, statusUpdate) => {
    updateMutation.mutate({ id, data: statusUpdate });
  };

  const handleSave = (id) => {
    const data = {
        status: tempStatus,
        next_stage_date: tempDate ? new Date(tempDate).toISOString() : null,
        remarks: tempRemarks,
        assigned_test_id: tempTestId ? parseInt(tempTestId) : null,
        assigned_coding_id: tempCodingId ? parseInt(tempCodingId) : null
    };
    updateMutation.mutate({ id, data });
  };

  if (isLoading) return <div className="text-center py-10">Loading all applications...</div>;
  if (error) return <div className="text-center py-10 text-red-500">Error loading applications</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h2 className="text-3xl font-black mb-8 text-slate-800">Application Dashboard</h2>
      <div className="bg-white shadow-xl rounded-3xl overflow-hidden border border-slate-100">
        <ul className="divide-y divide-slate-100">
          {applications?.map((app) => (
            <li key={app.id}>
              <div className="px-8 py-8 hover:bg-slate-50/50 transition-colors">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">CANDIDATE #{app.id}</p>
                    <h3 className="text-xl font-bold text-slate-800">{app.email || app.user_id}</h3>
                  </div>
                  <div className="flex gap-3">
                    <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                        app.status === 'shortlisted' ? 'bg-green-100 text-green-700' : 
                        app.status === 'pending' ? 'bg-orange-100 text-orange-700' :
                        app.status === 'test_assigned' ? 'bg-blue-100 text-blue-700' :
                        app.status === 'test_completed' ? 'bg-indigo-100 text-indigo-700' :
                        'bg-slate-100 text-slate-700'
                    }`}>{app.status.replace('_', ' ')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                  <div className="lg:col-span-2 space-y-4">
                    {/* ATS Score Row - NEW */}
                    <div className="bg-slate-900 rounded-2xl p-6 text-white relative overflow-hidden shadow-lg">
                       <div className="absolute top-0 right-0 p-4">
                         <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-md">
                           <span className="text-xl font-black">{atsAnalysis[app.id]?.overall_score || '--'}</span>
                         </div>
                       </div>
                       
                       <div className="flex items-center gap-2 mb-4">
                         <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                         <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">CoreHire AI • ATS Analysis</p>
                       </div>

                       {atsAnalysis[app.id] ? (
                         <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-500">
                            <div className="flex items-end justify-between">
                               <div>
                                 <h4 className="text-2xl font-black">{atsAnalysis[app.id].score_label}</h4>
                                 <p className="text-xs text-slate-400 mt-1 max-w-md">{atsAnalysis[app.id].summary}</p>
                               </div>
                            </div>
                            
                            <div className="grid grid-cols-3 gap-4 pt-2">
                               <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Keywords</p>
                                  <p className="text-sm font-bold text-blue-400">{atsAnalysis[app.id].keyword_match_pct}%</p>
                               </div>
                               <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Formatting</p>
                                  <p className="text-sm font-bold text-indigo-400">{atsAnalysis[app.id].formatting_pct}%</p>
                               </div>
                               <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Relevance</p>
                                  <p className="text-sm font-bold text-green-400">{atsAnalysis[app.id].relevance_pct}%</p>
                               </div>
                            </div>

                            <div className="flex flex-wrap gap-2 pt-2">
                               {atsAnalysis[app.id].matched_keywords.slice(0, 5).map(k => (
                                 <span key={k} className="px-2 py-1 bg-green-500/20 text-green-400 text-[8px] font-black rounded-md border border-green-500/30">✓ {k.toUpperCase()}</span>
                               ))}
                               {atsAnalysis[app.id].missing_keywords.slice(0, 3).map(k => (
                                 <span key={k} className="px-2 py-1 bg-red-500/20 text-red-400 text-[8px] font-black rounded-md border border-red-500/30">× {k.toUpperCase()}</span>
                               ))}
                            </div>
                         </div>
                       ) : (
                         <div className="flex flex-col items-center justify-center py-4">
                            <button 
                              onClick={() => handleAtsRun(app)}
                              disabled={isAnalyzing[app.id]}
                              className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white px-8 py-3 rounded-xl text-xs font-black transition-all flex items-center gap-2"
                            >
                              {isAnalyzing[app.id] ? (
                                <>
                                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                  ANALYZING...
                                </>
                              ) : "RUN ATS ANALYSIS"}
                            </button>
                            <p className="text-[8px] text-slate-500 font-bold uppercase mt-3 tracking-widest">Evaluate against JD requirements</p>
                         </div>
                       )}
                    </div>

                    {/* OIR Results Display */}
                    <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-5 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">OIR Assessment</p>
                        <span className="text-sm font-bold text-slate-700">
                          {app.assigned_test_id ? (oirTests?.find(t => t.id === app.assigned_test_id)?.test_name || "Test Assigned") : "No test assigned"}
                        </span>
                      </div>
                      {app.oir_results?.[0] ? (
                        <div className="text-right">
                          <span className="text-xl font-black text-blue-600 block">{app.oir_results[0].score}/45</span>
                          <span className="text-[10px] font-bold text-blue-400 uppercase">FINAL SCORE</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-tight italic">
                          {app.assigned_test_id ? "Awaiting submission" : "NOT ASSIGNED"}
                        </span>
                      )}
                    </div>

                    {/* Coding Results Display */}
                    <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-5 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Coding Round</p>
                        <span className="text-sm font-bold text-slate-700">
                          {app.assigned_coding_id ? (codingProblems?.find(p => p.id === app.assigned_coding_id)?.title || "Problem Assigned") : "No problem assigned"}
                        </span>
                      </div>
                      {app.coding_submissions?.[0] ? (
                        <div className="text-right">
                          <span className="text-xl font-black text-indigo-600 block">{app.coding_submissions[0].passed_count}/{app.coding_submissions[0].total_count}</span>
                          <span className="text-[10px] font-bold text-indigo-400 uppercase">{app.coding_submissions[0].status}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-tight italic">
                          {app.assigned_coding_id ? "Awaiting submission" : "NOT ASSIGNED"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    {editingApp === app.id ? (
                      <div className="bg-slate-100 p-6 rounded-3xl space-y-4 border border-slate-200">
                         <div>
                           <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Change Status</label>
                           <select value={tempStatus} onChange={(e) => setTempStatus(e.target.value)} className="w-full text-xs font-bold p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none">
                              {STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.toUpperCase().replace('_', ' ')}</option>)}
                           </select>
                         </div>
                         <div>
                           <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Assign OIR</label>
                           <select value={tempTestId} onChange={(e) => setTempTestId(e.target.value)} className="w-full text-xs font-bold p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none">
                              <option value="">None</option>
                              {oirTests?.map(t => <option key={t.id} value={t.id}>{t.test_name}</option>)}
                           </select>
                         </div>
                         <div>
                           <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Assign Coding</label>
                           <select value={tempCodingId} onChange={(e) => setTempCodingId(e.target.value)} className="w-full text-xs font-bold p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none">
                              <option value="">None</option>
                              {codingProblems?.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                           </select>
                         </div>
                         <div className="flex gap-2 pt-2">
                            <button onClick={() => handleSave(app.id)} className="flex-grow bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-xs font-black shadow-lg shadow-blue-200 transition-all">SAVE</button>
                            <button onClick={() => setEditingApp(null)} className="px-6 bg-white text-slate-600 border border-slate-200 py-3 rounded-xl text-xs font-black hover:bg-slate-50 transition-all">CANCEL</button>
                         </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {app.status === 'pending' && (
                          <button 
                            onClick={() => {
                              // Automatically assign first test and problem if they exist as a default "Pass Resume" action
                              const firstTest = oirTests?.[0]?.id;
                              const firstProb = codingProblems?.[0]?.id;
                              handleQuickUpdate(app.id, { 
                                status: 'test_assigned', 
                                assigned_test_id: firstTest, 
                                assigned_coding_id: firstProb,
                                remarks: "Resume approved. Assessments assigned."
                              });
                            }}
                            className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl text-xs font-black shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-95 transition-all"
                          >
                            PASS RESUME & ASSIGN TEST
                          </button>
                        )}
                        
                        {app.status === 'test_completed' && (
                          <button 
                            onClick={() => handleQuickUpdate(app.id, { status: 'shortlisted', remarks: "Tests cleared. Moving to interview." })}
                            className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl text-xs font-black shadow-xl shadow-green-200 hover:scale-[1.02] active:scale-95 transition-all"
                          >
                            FORWARD TO INTERVIEW
                          </button>
                        )}

                        <button onClick={() => handleEditClick(app)} className="w-full py-4 border-2 border-dashed border-slate-200 text-slate-500 rounded-2xl text-xs font-black hover:bg-slate-50 hover:border-slate-300 transition-all">
                          MANUAL UPDATE
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default AllApplications;

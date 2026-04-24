import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { applicationsApi } from '../../api/applications';
import axios from 'axios';
import { Brain, CheckCircle, XCircle, Search, Filter, ArrowUpRight, Loader2, Sparkles } from 'lucide-react';

const AtsChecker = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState({});
  const [localAnalysis, setLocalAnalysis] = useState({});

  const { data: applications, isLoading } = useQuery({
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

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => applicationsApi.updateApplication(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allApplications'] });
    },
  });

  const handleAtsRun = async (app) => {
    const job = jobs?.find(j => j.id === app.job_id);
    if (!job) return alert("Job not found");

    setIsAnalyzing(prev => ({ ...prev, [app.id]: true }));
    try {
      const response = await axios.post('http://localhost:8000/ats/score', {
        resume_text: app.cover_letter || "Candidate resume text placeholder", // In real app, extract text from resume_url
        jd_text: job.description
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      const analysisData = response.data;
      
      // Persist to DB
      await updateMutation.mutateAsync({
        id: app.id,
        data: {
          ats_score: analysisData.overall_score,
          ats_json: JSON.stringify(analysisData)
        }
      });

      setLocalAnalysis(prev => ({ ...prev, [app.id]: analysisData }));
    } catch (err) {
      console.error(err);
      alert("ATS Analysis failed");
    } finally {
      setIsAnalyzing(prev => ({ ...prev, [app.id]: false }));
    }
  };

  const handleShortlist = (app) => {
    updateMutation.mutate({
      id: app.id,
      data: { status: 'shortlisted', remarks: 'Shortlisted based on high ATS score.' }
    });
  };

  const handleReject = (app) => {
    updateMutation.mutate({
      id: app.id,
      data: { status: 'rejected', remarks: 'Rejected based on ATS analysis.' }
    });
  };

  const filteredApps = applications?.filter(app => 
    (app.email?.toLowerCase().includes(searchTerm.toLowerCase()) || 
     app.status.includes(searchTerm.toLowerCase())) &&
    app.status === 'pending'
  );

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center min-h-[400px]">
      <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
      <p className="text-slate-500 font-bold animate-pulse">Loading AI Analysis Pipeline...</p>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <Brain className="text-blue-600 w-10 h-10" />
            ATS Model Evaluation
          </h1>
          <p className="text-slate-500 font-medium mt-1">AI-powered resume screening and candidate shortlisting</p>
        </div>
        
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="Search candidates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 pr-6 py-4 bg-white border border-slate-200 rounded-2xl w-full md:w-80 shadow-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {filteredApps?.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Filter className="text-slate-300 w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">No pending applications found</h3>
            <p className="text-slate-500 max-w-sm mx-auto mt-2">All current applications have been processed or none match your search criteria.</p>
          </div>
        ) : (
          filteredApps?.map((app) => {
            const analysis = localAnalysis[app.id] || (app.ats_json ? JSON.parse(app.ats_json) : null);
            const job = jobs?.find(j => j.id === app.job_id);

            return (
              <div key={app.id} className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden group hover:border-blue-500/50 transition-all duration-300">
                <div className="p-8">
                  <div className="flex flex-col lg:flex-row gap-8">
                    {/* Left Side: Candidate Info */}
                    <div className="lg:w-1/3 border-b lg:border-b-0 lg:border-r border-slate-100 pb-8 lg:pb-0 lg:pr-8">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg shadow-blue-200">
                          {app.email?.[0].toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-slate-900 leading-tight truncate max-w-[200px]">
                            {app.email}
                          </h3>
                          <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mt-1">
                            {job?.title || 'Unknown Role'}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="bg-slate-50 rounded-2xl p-4">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Applied On</p>
                          <p className="text-sm font-bold text-slate-700">{new Date(app.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                        </div>
                        <button className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-black hover:bg-slate-50 transition-all flex items-center justify-center gap-2 group/btn">
                          VIEW RESUME 
                          <ArrowUpRight size={14} className="group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                        </button>
                      </div>
                    </div>

                    {/* Right Side: ATS Analysis */}
                    <div className="flex-1">
                      {analysis ? (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                            <div className="flex items-center gap-3">
                              <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                analysis.overall_score >= 75 ? 'bg-green-100 text-green-700' :
                                analysis.overall_score >= 55 ? 'bg-orange-100 text-orange-700' :
                                'bg-red-100 text-red-700'
                              }`}>
                                {analysis.score_label}
                              </div>
                              <div className="flex items-center gap-1.5 text-blue-600">
                                <Sparkles size={16} />
                                <span className="text-[10px] font-black uppercase tracking-widest">AI EVALUATED</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-4xl font-black text-slate-900">{analysis.overall_score}</span>
                              <span className="text-slate-400 font-bold text-sm">/100</span>
                            </div>
                          </div>

                          <p className="text-slate-600 text-sm leading-relaxed mb-6 bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50 italic">
                            "{analysis.summary}"
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Keywords</p>
                              <div className="flex items-end justify-between">
                                <span className="text-xl font-black text-blue-600">{analysis.keyword_match_pct}%</span>
                                <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div className="h-full bg-blue-500" style={{ width: `${analysis.keyword_match_pct}%` }}></div>
                                </div>
                              </div>
                            </div>
                            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Formatting</p>
                              <div className="flex items-end justify-between">
                                <span className="text-xl font-black text-indigo-600">{analysis.formatting_pct}%</span>
                                <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div className="h-full bg-indigo-500" style={{ width: `${analysis.formatting_pct}%` }}></div>
                                </div>
                              </div>
                            </div>
                            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Relevance</p>
                              <div className="flex items-end justify-between">
                                <span className="text-xl font-black text-green-600">{analysis.relevance_pct}%</span>
                                <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div className="h-full bg-green-500" style={{ width: `${analysis.relevance_pct}%` }}></div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-4 items-center justify-between">
                            <div className="flex flex-wrap gap-2">
                              {analysis.matched_keywords.slice(0, 4).map(k => (
                                <span key={k} className="px-3 py-1 bg-green-50 text-green-700 text-[10px] font-black rounded-lg border border-green-100 flex items-center gap-1">
                                  <CheckCircle size={12} /> {k.toUpperCase()}
                                </span>
                              ))}
                              {analysis.missing_keywords.slice(0, 2).map(k => (
                                <span key={k} className="px-3 py-1 bg-red-50 text-red-700 text-[10px] font-black rounded-lg border border-red-100 flex items-center gap-1">
                                  <XCircle size={12} /> {k.toUpperCase()}
                                </span>
                              ))}
                            </div>
                            
                            <div className="flex gap-3 mt-4 md:mt-0">
                              <button 
                                onClick={() => handleShortlist(app)}
                                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-black shadow-lg shadow-green-200 transition-all active:scale-95"
                              >
                                SHORTLIST
                              </button>
                              <button 
                                onClick={() => handleReject(app)}
                                className="px-6 py-3 bg-white border-2 border-red-100 text-red-600 hover:bg-red-50 rounded-xl text-xs font-black transition-all active:scale-95"
                              >
                                REJECT
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center py-12 text-center">
                          <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Brain className="text-blue-600 w-10 h-10" />
                          </div>
                          <h4 className="text-lg font-bold text-slate-800">Analyze with CoreHire AI</h4>
                          <p className="text-slate-500 text-sm max-w-xs mt-2 mb-6">Process this resume through our ATS model to get a compatibility score and detailed insights.</p>
                          <button 
                            onClick={() => handleAtsRun(app)}
                            disabled={isAnalyzing[app.id]}
                            className="bg-slate-900 hover:bg-blue-600 disabled:bg-slate-400 text-white px-10 py-4 rounded-2xl text-xs font-black transition-all shadow-xl shadow-slate-200 flex items-center gap-3"
                          >
                            {isAnalyzing[app.id] ? (
                              <>
                                <Loader2 size={18} className="animate-spin" />
                                RUNNING ANALYSIS...
                              </>
                            ) : (
                              <>
                                <Sparkles size={18} />
                                RUN ATS ANALYSIS
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AtsChecker;

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { applicationsApi } from '../../api/applications';
import { Users, FileCheck, Award, TrendingUp, Code } from 'lucide-react';
import { Link } from 'react-router-dom';

const AdminOverview = () => {
  const { data: applications, isLoading } = useQuery({
    queryKey: ['allApplications'],
    queryFn: () => applicationsApi.getAllApplications(),
  });

  if (isLoading) return <div className="animate-pulse">Loading admin metrics...</div>;

  const totalApps = applications?.length || 0;
  const shortlisted = applications?.filter(a => a.status === 'shortlisted').length || 0;
  const testCompleted = applications?.filter(a => a.status === 'test_completed').length || 0;
  const pendingReview = applications?.filter(a => a.status === 'pending').length || 0;

  const stats = [
    { name: 'Total Applications', value: totalApps, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'Pending Review', value: pendingReview, icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-50' },
    { name: 'Test Completed', value: testCompleted, icon: FileCheck, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { name: 'Shortlisted', value: shortlisted, icon: Award, color: 'text-green-600', bg: 'bg-green-50' },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-black text-slate-800 mb-2">Recruitment Overview</h1>
      <p className="text-slate-500 mb-10 font-medium">Manage your hiring pipeline and candidate evaluations.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center mb-4`}>
              <stat.icon size={24} />
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.name}</p>
            <p className="text-3xl font-black text-slate-800">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
          <h3 className="text-xl font-black text-slate-800 mb-6">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link to="/admin/oir/create" className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50 transition-all group">
               <FileCheck className="text-slate-400 group-hover:text-blue-600 mb-2" />
               <p className="font-bold text-slate-800">Create OIR Test</p>
               <p className="text-xs text-slate-500">Add new aptitude tests</p>
            </Link>
            <Link to="/admin/coding/create" className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all group">
               <Code className="text-slate-400 group-hover:text-indigo-600 mb-2" />
               <p className="font-bold text-slate-800">New Coding Task</p>
               <p className="text-xs text-slate-500">Design technical problems</p>
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
          <h3 className="text-xl font-black text-slate-800 mb-6">Recent Activity</h3>
          {applications?.length === 0 ? (
            <p className="text-slate-500 italic">No applications to show yet.</p>
          ) : (
            <div className="space-y-4">
              {applications?.slice(0, 4).map((app) => (
                <div key={app.id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-black">
                      {app.email?.[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{app.email?.split('@')[0]}</p>
                      <p className="text-[10px] text-slate-400">Applied for Job #{app.job_id}</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                    app.status === 'shortlisted' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {app.status}
                  </span>
                </div>
              ))}
              <Link to="/admin/applications" className="block text-center text-sm font-bold text-blue-600 hover:text-blue-700 pt-2">
                View Evaluation Queue
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOverview;

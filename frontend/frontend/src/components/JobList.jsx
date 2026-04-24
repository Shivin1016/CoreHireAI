import React, { useState } from 'react';
import { useJobs } from '../hooks/useJobs';
import { MapPin, Building2, Clock } from 'lucide-react';
import JobDetailModal from './JobDetailModal';

const JobList = () => {
  const { data: jobs, isLoading, isError, error } = useJobs();
  const [selectedJobId, setSelectedJobId] = useState(null);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-lg text-center my-8 max-w-3xl mx-auto border border-red-100">
        <p className="font-semibold">Error loading jobs</p>
        <p className="text-sm mt-1">{error.message || "Please ensure the backend is running on localhost:8000"}</p>
      </div>
    );
  }

  if (!jobs || jobs.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-gray-100 max-w-4xl mx-auto my-8">
        <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Building2 className="text-gray-400" size={24} />
        </div>
        <h3 className="text-lg font-medium text-gray-900">No jobs found</h3>
        <p className="text-gray-500 mt-1">There are currently no open positions.</p>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Recommended Jobs</h2>
            <p className="text-gray-500 mt-1">Discover opportunities tailored for you</p>
          </div>
          <div className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            {jobs.length} open
          </div>
        </div>
        
        <div className="grid gap-4">
          {jobs.map((job) => (
            <div 
              key={job.id} 
              onClick={() => setSelectedJobId(job.id)}
              className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-blue-100 transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-50 transition-colors">
                    <Building2 className="text-gray-400 group-hover:text-blue-500 transition-colors" size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">{job.title}</h3>
                    <p className="text-gray-600 font-medium text-sm mt-0.5">{job.company}</p>
                    
                    <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500">
                      <span className="flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-md">
                        <MapPin size={14} className="text-gray-400" />
                        {job.location}
                      </span>
                      <span className="flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-md">
                        <Clock size={14} className="text-gray-400" />
                        {new Date(job.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
                <button className="hidden sm:block opacity-0 group-hover:opacity-100 transition-opacity bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2 rounded-lg text-sm shadow-sm">
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <JobDetailModal 
        isOpen={!!selectedJobId} 
        onClose={() => setSelectedJobId(null)} 
        jobId={selectedJobId} 
      />
    </>
  );
};

export default JobList;

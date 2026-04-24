import React, { useState } from 'react';
import { X, MapPin, Building2, Clock, Briefcase } from 'lucide-react';
import { useJobDetail } from '../hooks/useJobs';
import ApplyModal from './ApplyModal';

const JobDetailModal = ({ isOpen, onClose, jobId }) => {
  const { data: job, isLoading, isError } = useJobDetail(isOpen ? jobId : null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
          
          <div className="flex justify-between items-center p-6 border-b border-gray-100 flex-shrink-0 sticky top-0 bg-white z-10">
            <h2 className="text-2xl font-bold text-gray-800">Job Details</h2>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors bg-gray-100 hover:bg-gray-200 rounded-full p-2"
            >
              <X size={20} />
            </button>
          </div>
          
          <div className="p-6 overflow-y-auto flex-grow">
            {isLoading ? (
              <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : isError ? (
              <div className="text-center py-10 text-red-500">Failed to load job details.</div>
            ) : job ? (
              <div>
                <div className="flex flex-col md:flex-row justify-between md:items-start gap-4 mb-8 border-b border-gray-100 pb-8">
                  <div className="flex gap-4">
                    <div className="w-16 h-16 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0 text-blue-600">
                      <Building2 size={32} />
                    </div>
                    <div>
                      <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{job.title}</h1>
                      <p className="text-lg text-gray-600 font-medium mt-1">{job.company}</p>
                      
                      <div className="flex flex-wrap items-center gap-3 mt-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-md font-medium">
                          <MapPin size={16} className="text-gray-400" />
                          {job.location}
                        </span>
                        <span className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-md font-medium">
                          <Briefcase size={16} className="text-gray-400" />
                          Full-time
                        </span>
                        <span className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-md font-medium">
                          <Clock size={16} className="text-gray-400" />
                          Posted {new Date(job.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setIsApplyModalOpen(true)}
                    className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-xl shadow-md shadow-blue-200 transition-all hover:shadow-lg flex-shrink-0"
                  >
                    Apply Now
                  </button>
                </div>

                <div className="prose max-w-none">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">About the Role</h3>
                  <div className="text-gray-600 whitespace-pre-wrap leading-relaxed">
                    {job.description}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {job && (
        <ApplyModal 
          isOpen={isApplyModalOpen}
          onClose={() => setIsApplyModalOpen(false)}
          job={job}
        />
      )}
    </>
  );
};

export default JobDetailModal;

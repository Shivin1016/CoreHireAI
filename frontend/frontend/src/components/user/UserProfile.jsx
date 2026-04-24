import React, { useState } from 'react';
import { User, Mail, Phone, MapPin, Briefcase, Upload, Save } from 'lucide-react';

const UserProfile = () => {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setIsSaving(true);
    // Simulate save
    setTimeout(() => {
      setIsSaving(false);
      alert("Profile updated successfully! (Mocked)");
    }, 1000);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-black text-gray-800 mb-2">My Profile</h1>
      <p className="text-gray-500 mb-8 font-medium">Update your personal information and resume.</p>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Basic Information */}
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <User size={20} className="text-blue-500" /> Basic Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
              <input 
                type="text" 
                defaultValue="John Doe"
                className="w-full bg-slate-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-blue-500 focus:bg-white transition-all text-gray-800 font-medium"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="email" 
                  defaultValue="candidate@example.com"
                  readOnly
                  className="w-full bg-gray-100 border border-gray-200 rounded-xl pl-12 pr-4 py-3 outline-none text-gray-500 font-medium cursor-not-allowed"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Phone Number</label>
              <div className="relative">
                <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="tel" 
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-slate-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 outline-none focus:border-blue-500 focus:bg-white transition-all text-gray-800 font-medium"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Location</label>
              <div className="relative">
                <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="e.g. New York, USA"
                  className="w-full bg-slate-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 outline-none focus:border-blue-500 focus:bg-white transition-all text-gray-800 font-medium"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Professional Information */}
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Briefcase size={20} className="text-indigo-500" /> Professional Details
          </h2>
          
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Headline / Current Title</label>
              <input 
                type="text" 
                placeholder="e.g. Frontend React Developer"
                className="w-full bg-slate-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-blue-500 focus:bg-white transition-all text-gray-800 font-medium"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Top Skills (comma separated)</label>
              <input 
                type="text" 
                placeholder="React, Node.js, Python"
                className="w-full bg-slate-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-blue-500 focus:bg-white transition-all text-gray-800 font-medium"
              />
            </div>
            
            {/* Resume Upload */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Resume Document</label>
              <div className="border-2 border-dashed border-gray-300 rounded-2xl p-10 text-center hover:bg-slate-50 hover:border-blue-400 transition-colors cursor-pointer group">
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Upload size={28} className="text-blue-500" />
                </div>
                <p className="font-bold text-gray-700 mb-1">Click to upload a new resume</p>
                <p className="text-sm text-gray-500">PDF, DOCX up to 5MB</p>
                <input type="file" className="hidden" />
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end pt-4">
          <button 
            type="submit"
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl font-black flex items-center gap-2 transition-all shadow-lg shadow-blue-200 disabled:opacity-70"
          >
            {isSaving ? (
              <>Saving...</>
            ) : (
              <><Save size={20} /> Save Changes</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UserProfile;

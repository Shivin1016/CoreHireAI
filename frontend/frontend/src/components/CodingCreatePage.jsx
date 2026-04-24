import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { Code2, Plus, AlertCircle, Save, ArrowLeft } from 'lucide-react';

const CodingCreatePage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    difficulty: 'Easy',
    sample_input: '',
    sample_output: '',
    test_cases_input: '',
    test_cases_output: ''
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const response = await axios.post('http://127.0.0.1:8000/coding/problems', data, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    onSuccess: () => {
      alert('Problem Created Successfully!');
      navigate('/admin/applications');
    },
    onError: (err) => {
      alert('Error creating problem: ' + (err.response?.data?.detail || err.message));
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description) {
      alert('Title and Description are required!');
      return;
    }
    createMutation.mutate(formData);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-8 font-bold text-sm"
      >
        <ArrowLeft size={16} /> Back to Admin
      </button>

      <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-white">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
               <Code2 size={24} />
            </div>
            <h2 className="text-3xl font-black">Create Coding Problem</h2>
          </div>
          <p className="text-blue-100 text-sm opacity-80">Define a new technical challenge for candidates.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Problem Title</label>
              <input 
                type="text" 
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="e.g., Reverse a String"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 outline-none transition-all font-medium"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Difficulty Level</label>
              <select 
                value={formData.difficulty}
                onChange={(e) => setFormData({...formData, difficulty: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 outline-none transition-all font-medium"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Description & Constraints</label>
            <textarea 
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              placeholder="Describe the problem, input format, and output expectations..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 outline-none transition-all font-medium h-32"
            />
          </div>

          {/* Public Sample Case */}
          <div className="bg-blue-50/50 p-6 rounded-[2rem] border border-blue-100 space-y-6">
            <div className="flex items-center gap-2 text-blue-700 font-black text-xs uppercase tracking-widest">
              <Plus size={14} /> Public Sample Case
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Sample Input</label>
                <textarea 
                  value={formData.sample_input}
                  onChange={(e) => setFormData({...formData, sample_input: e.target.value})}
                  placeholder="e.g., hello"
                  className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:border-blue-500 outline-none transition-all font-mono text-sm h-24"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Sample Output</label>
                <textarea 
                  value={formData.sample_output}
                  onChange={(e) => setFormData({...formData, sample_output: e.target.value})}
                  placeholder="e.g., olleh"
                  className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:border-blue-500 outline-none transition-all font-mono text-sm h-24"
                />
              </div>
            </div>
          </div>

          {/* Private Hidden Cases */}
          <div className="bg-indigo-50/50 p-6 rounded-[2rem] border border-indigo-100 space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-700 font-black text-xs uppercase tracking-widest">
                  <AlertCircle size={14} /> Hidden Test Cases (Private)
                </div>
                <span className="text-[10px] font-bold text-indigo-400 italic">Use pipe (|) to separate multiple cases</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Hidden Inputs</label>
                <textarea 
                  value={formData.test_cases_input}
                  onChange={(e) => setFormData({...formData, test_cases_input: e.target.value})}
                  placeholder="e.g., world|Unstop|Hiring"
                  className="w-full px-4 py-3 rounded-xl border border-indigo-200 focus:border-indigo-500 outline-none transition-all font-mono text-sm h-24"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Hidden Outputs</label>
                <textarea 
                  value={formData.test_cases_output}
                  onChange={(e) => setFormData({...formData, test_cases_output: e.target.value})}
                  placeholder="e.g., dlrow|potsnU|gniriH"
                  className="w-full px-4 py-3 rounded-xl border border-indigo-200 focus:border-indigo-500 outline-none transition-all font-mono text-sm h-24"
                />
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={createMutation.isPending}
            className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {createMutation.isPending ? <Clock className="animate-spin" /> : <Save size={24} />}
            {createMutation.isPending ? 'CREATING...' : 'PUBLISH PROBLEM'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CodingCreatePage;

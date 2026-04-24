import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';

const API_URL = 'http://127.0.0.1:8000/questions';

const QuestionManager = () => {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_option: 'a',
    category: 'aptitude'
  });

  const { data: questions, isLoading } = useQuery({
    queryKey: ['questions'],
    queryFn: async () => {
      const response = await axios.get(API_URL);
      return response.data;
    }
  });

  const createMutation = useMutation({
    mutationFn: (newQuestion) => axios.post(API_URL, newQuestion, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['questions']);
      setIsAdding(false);
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => axios.delete(`${API_URL}/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    }),
    onSuccess: () => queryClient.invalidateQueries(['questions'])
  });

  const resetForm = () => {
    setFormData({
      text: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_option: 'a',
      category: 'aptitude'
    });
  };

  if (isLoading) return <div className="text-center py-10">Loading questions...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Manage Aptitude Questions</h2>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Add Question
        </button>
      </div>

      {isAdding && (
        <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100 mb-8 animate-in fade-in slide-in-from-top-4 duration-300">
          <h3 className="font-bold text-lg mb-4">New Question</h3>
          <div className="space-y-4">
            <textarea 
              placeholder="Question text"
              className="w-full p-3 border border-gray-200 rounded-lg outline-none focus:border-blue-500 min-h-[100px]"
              value={formData.text}
              onChange={(e) => setFormData({...formData, text: e.target.value})}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {['a', 'b', 'c', 'd'].map(opt => (
                <div key={opt} className="flex items-center gap-2">
                  <span className="uppercase font-bold text-gray-400 w-4">{opt}:</span>
                  <input 
                    type="text"
                    placeholder={`Option ${opt.toUpperCase()}`}
                    className="flex-grow p-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    value={formData[`option_${opt}`]}
                    onChange={(e) => setFormData({...formData, [`option_${opt}`]: e.target.value})}
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Correct Answer</label>
                <select 
                  className="p-2 border border-gray-200 rounded-lg outline-none"
                  value={formData.correct_option}
                  onChange={(e) => setFormData({...formData, correct_option: e.target.value})}
                >
                  {['a', 'b', 'c', 'd'].map(opt => (
                    <option key={opt} value={opt}>Option {opt.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="flex-grow flex justify-end gap-3 mt-auto">
                <button 
                  onClick={() => setIsAdding(false)}
                  className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => createMutation.mutate(formData)}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Save Question
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4">
        {questions?.map((q) => (
          <div key={q.id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start gap-4 mb-4">
              <p className="font-medium text-gray-800 flex-grow">{q.text}</p>
              <button 
                onClick={() => deleteMutation.mutate(q.id)}
                className="text-gray-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-colors"
              >
                <Trash2 size={18} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {['a', 'b', 'c', 'd'].map(opt => (
                <div 
                  key={opt} 
                  className={`p-2 rounded-lg border ${q.correct_option === opt ? 'border-green-200 bg-green-50 text-green-700 font-bold' : 'border-gray-50 bg-gray-50 text-gray-600'}`}
                >
                  <span className="uppercase mr-2 opacity-50">{opt}:</span>
                  {q[`option_${opt}`]}
                </div>
              ))}
            </div>
          </div>
        ))}
        {questions?.length === 0 && !isAdding && (
          <div className="text-center py-20 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
            <p className="text-gray-400">No questions added yet. Start by adding one!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionManager;

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Plus, Trash2, Image as ImageIcon, Check, Loader2 } from 'lucide-react';

const makeEmptyQuestion = () => ({
  question_text: "",
  options: ["", "", "", ""],
  correct_option: "0",
  image: null,
  imagePreview: null
});

const OirCreatePage = () => {
  const navigate = useNavigate();
  const [testName, setTestName] = useState("");
  const [questions, setQuestions] = useState([makeEmptyQuestion()]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleAddQuestion = () => {
    setQuestions([...questions, makeEmptyQuestion()]);
  };

  const handleRemoveQuestion = (index) => {
    if (questions.length === 1) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestion = (index, field, value) => {
    const newQuestions = [...questions];
    newQuestions[index][field] = value;
    setQuestions(newQuestions);
  };

  const updateOption = (qIndex, oIndex, value) => {
    const newQuestions = [...questions];
    newQuestions[qIndex].options[oIndex] = value;
    setQuestions(newQuestions);
  };

  const handleImageChange = (index, file) => {
    if (!file) return;
    const newQuestions = [...questions];
    newQuestions[index].image = file;
    newQuestions[index].imagePreview = URL.createObjectURL(file);
    setQuestions(newQuestions);
  };

  const handleSubmit = async () => {
    if (!testName.trim()) return setError("Test name is required");
    setError("");
    setSubmitting(true);

    try {
      // 1. Create the Test Header
      const testResponse = await axios.post('http://127.0.0.1:8000/oir/tests', {
        test_name: testName,
        total_questions: questions.length
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      const testId = testResponse.data.id;

      // 2. Upload Questions one by one
      for (const q of questions) {
        const formData = new FormData();
        formData.append('question_text', q.question_text);
        formData.append('correct_option', q.correct_option);
        
        q.options.forEach(opt => {
          formData.append('options', opt);
        });

        if (q.image) {
          formData.append('image', q.image);
        }

        await axios.post(`http://127.0.0.1:8000/oir/tests/${testId}/questions`, formData, {
          headers: { 
            Authorization: `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      alert("OIR Test created successfully!");
      navigate('/admin/applications');
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to create test");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-black text-gray-800">Create OIR Test</h2>
          <p className="text-gray-500">Add questions and options for the intelligence assessment.</p>
        </div>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center gap-2"
        >
          {submitting ? <Loader2 className="animate-spin" /> : <Check size={20} />}
          {submitting ? "Saving Test..." : "Publish Test"}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl mb-8 flex items-center gap-2">
          <span>⚠️</span> {error}
        </div>
      )}

      <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 mb-8">
        <label className="block text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Test Name</label>
        <input
          type="text"
          value={testName}
          onChange={(e) => setTestName(e.target.value)}
          placeholder="e.g. OIR Set A"
          className="w-full text-2xl font-bold border-b-2 border-gray-100 focus:border-blue-500 outline-none pb-2 transition-colors"
        />
      </div>

      <div className="space-y-12">
        {questions.map((q, qIndex) => (
          <div key={qIndex} className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 relative group">
            <div className="absolute -left-4 top-8 w-12 h-12 bg-slate-800 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-xl">
              {qIndex + 1}
            </div>
            
            <button
              onClick={() => handleRemoveQuestion(qIndex)}
              className="absolute right-8 top-8 text-gray-300 hover:text-red-500 transition-colors"
            >
              <Trash2 size={20} />
            </button>

            <div className="grid md:grid-cols-3 gap-8 mt-4">
              <div className="md:col-span-2 space-y-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Question Text</label>
                  <textarea
                    value={q.question_text}
                    onChange={(e) => updateQuestion(qIndex, 'question_text', e.target.value)}
                    placeholder="Enter question description..."
                    className="w-full p-4 bg-gray-50 rounded-2xl border border-gray-100 focus:border-blue-300 outline-none min-h-[100px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {q.options.map((opt, oIndex) => (
                    <div key={oIndex}>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Option {String.fromCharCode(65 + oIndex)}</label>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => updateOption(qIndex, oIndex, e.target.value)}
                        placeholder={`Option ${String.fromCharCode(65 + oIndex)}`}
                        className="w-full p-3 bg-gray-50 rounded-xl border border-gray-100 focus:border-blue-300 outline-none text-sm"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex-grow">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Correct Answer</label>
                    <select
                      value={q.correct_option}
                      onChange={(e) => updateQuestion(qIndex, 'correct_option', e.target.value)}
                      className="w-full p-3 bg-blue-50 border border-blue-100 text-blue-700 font-bold rounded-xl outline-none"
                    >
                      {q.options.map((_, i) => (
                        <option key={i} value={i.toString()}>Option {String.fromCharCode(65 + i)}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Question Image</label>
                <div className="relative aspect-square bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center overflow-hidden hover:border-blue-300 transition-colors">
                  {q.imagePreview ? (
                    <>
                      <img src={q.imagePreview} alt="Preview" className="w-full h-full object-contain p-2" />
                      <button 
                        onClick={() => updateQuestion(qIndex, 'imagePreview', null)}
                        className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-2">
                      <ImageIcon size={40} className="text-gray-300" />
                      <span className="text-xs font-bold text-gray-400">Upload Image</span>
                      <input 
                        type="file" 
                        className="hidden" 
                        onChange={(e) => handleImageChange(qIndex, e.target.files[0])} 
                        accept="image/*"
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={handleAddQuestion}
        className="w-full mt-12 py-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] text-slate-400 font-bold flex items-center justify-center gap-2 hover:bg-slate-100 hover:border-slate-300 transition-all"
      >
        <Plus size={24} />
        Add Question #{questions.length + 1}
      </button>

      <div className="mt-16 flex justify-center">
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="bg-blue-600 text-white px-12 py-4 rounded-3xl font-black text-xl hover:bg-blue-700 transition-all shadow-2xl shadow-blue-200 disabled:opacity-50"
        >
          {submitting ? "Publishing Assessment..." : "Create Assessment"}
        </button>
      </div>
    </div>
  );
};

export default OirCreatePage;

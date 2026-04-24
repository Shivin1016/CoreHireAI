import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { Timer, CheckCircle, ChevronLeft, ChevronRight, Flag, RotateCcw, LayoutGrid, ShieldAlert } from 'lucide-react';
import ProctoringSystem from './ProctoringSystem';

const API_BASE = 'http://127.0.0.1:8000/oir';

const TakeOirTest = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: optionIndex }
  const [status, setStatus] = useState({}); // { questionId: 'answered' | 'marked' | 'visited' }
  const [timeLeft, setTimeLeft] = useState(1800);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  const { data: test, isLoading, error } = useQuery({
    queryKey: ['oirTest', testId],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/tests/${testId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    retry: false // Don't retry on 403
  });

  const submitMutation = useMutation({
    mutationFn: (result) => axios.post(`${API_BASE}/tests/${testId}/submit`, result, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    }),
    onSuccess: () => {
      setIsSubmitted(true);
      setShowSummary(false);
    }
  });

  useEffect(() => {
    if (timeLeft > 0 && !isSubmitted && !isLoading && test) {
      const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && !isSubmitted) {
      handleSubmit();
    }
  }, [timeLeft, isSubmitted, isLoading, test]);

  useEffect(() => {
    if (test?.questions?.[currentIdx]) {
      const qId = test.questions[currentIdx].id;
      if (!status[qId]) {
        setStatus(prev => ({ ...prev, [qId]: 'visited' }));
      }
    }
  }, [currentIdx, test]);

  const handleAnswerSelect = (optionIndex) => {
    const qId = test.questions[currentIdx].id;
    setAnswers({ ...answers, [qId]: optionIndex.toString() });
  };

  const handleSaveAndNext = () => {
    const qId = test.questions[currentIdx].id;
    if (answers[qId]) {
      setStatus(prev => ({ ...prev, [qId]: 'answered' }));
    } else {
        setStatus(prev => ({ ...prev, [qId]: 'visited' })); // Treat as not answered but visited
    }
    
    if (currentIdx < test.questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
    }
  };

  const handleMarkForReview = () => {
    const qId = test.questions[currentIdx].id;
    setStatus(prev => ({ ...prev, [qId]: 'marked' }));
    
    if (currentIdx < test.questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
    }
  };

  const handleClear = () => {
    const qId = test.questions[currentIdx].id;
    const newAnswers = { ...answers };
    delete newAnswers[qId];
    setAnswers(newAnswers);
    setStatus(prev => ({ ...prev, [qId]: 'visited' }));
  };

  const handleSubmit = () => {
    submitMutation.mutate({
      test_id: parseInt(testId),
      answers: answers,
      time_taken_seconds: 1800 - timeLeft
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center h-screen bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
      <p className="text-gray-500 font-medium">Setting up your testing environment...</p>
    </div>
  );

  if (error) {
    if (error.response?.status === 403) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-slate-50 px-4">
          <div className="bg-white p-10 rounded-[2.5rem] shadow-xl border border-gray-100 max-w-md text-center">
            <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Flag size={32} className="text-amber-500" />
            </div>
            <h2 className="text-2xl font-black text-gray-800 mb-2">Already Attempted</h2>
            <p className="text-gray-500 mb-8 font-medium leading-relaxed">
              You have already submitted your responses for this assessment. Multiple attempts are not permitted for this test.
            </p>
            <button 
              onClick={() => navigate('/my-applications')}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
            >
              Back to My Applications
            </button>
          </div>
        </div>
      );
    }
    return <div className="text-center py-20 text-red-500">Error loading test.</div>;
  }

  if (isSubmitted) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="bg-white rounded-[2rem] shadow-2xl shadow-blue-100 overflow-hidden border border-gray-100">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-12 text-center text-white">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-full mb-6">
              <CheckCircle size={40} className="text-white" />
            </div>
            <h2 className="text-4xl font-black mb-2">Test Submitted!</h2>
            <p className="text-blue-100 text-lg">Your responses for {test.test_name} have been recorded successfully.</p>
          </div>
          <div className="p-12 text-center">
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Thank you for completing the assessment. Your results have been sent to the recruitment team for review. You will be notified of the next steps via email or your dashboard.
            </p>
            <div className="max-w-xs mx-auto">
              <button onClick={() => navigate('/my-applications')} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">Go to Dashboard</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = test.questions[currentIdx];

  return (
    <div className="min-h-screen bg-[#f0f4f7] flex flex-col font-sans">
      <header className="h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <span className="bg-blue-600 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">OIR TEST</span>
          <h1 className="font-bold text-gray-700 text-sm truncate max-w-md">{test.test_name}</h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-gray-600 bg-gray-50 px-3 py-1 rounded-full border border-gray-200">
            <Timer size={16} className="text-blue-500" />
            <span className={`font-mono font-bold ${timeLeft < 300 ? 'text-red-500' : ''}`}>{formatTime(timeLeft)}</span>
          </div>
          <button onClick={() => setShowSummary(true)} className="bg-blue-600 text-white px-4 py-1.5 rounded-md text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm">SUBMIT</button>
        </div>
      </header>

      <div className="flex-grow flex overflow-hidden">
        <div className="flex-grow flex flex-col overflow-y-auto">
          <div className="p-6 max-w-4xl mx-auto w-full">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 min-h-[500px] flex flex-col">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <span className="text-xs font-bold text-gray-500">QUESTION {currentIdx + 1}</span>
                <div className="flex items-center gap-2">
                   <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold">+1 Mark</span>
                   <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">-0.25 Mark</span>
                </div>
              </div>

              <div className="p-8 flex-grow">
                {currentQ.question_image && (
                  <div className="mb-8 flex justify-center">
                    <img src={`http://127.0.0.1:8000/${currentQ.question_image}`} alt="Question" className="max-h-72 object-contain rounded-lg border border-gray-100 p-2 bg-white" />
                  </div>
                )}
                <div className="text-lg text-gray-800 font-medium mb-8 leading-relaxed whitespace-pre-wrap">{currentQ.question_text || "Observe the images above and select the correct option."}</div>
                <div className="space-y-3 max-w-2xl">
                  {currentQ.options.map((opt, idx) => (
                    <label key={opt.id} className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${answers[currentQ.id] === idx.toString() ? 'border-blue-500 bg-blue-50' : 'border-gray-100 hover:border-blue-200 hover:bg-slate-50'}`}>
                      <input type="radio" name={`q-${currentQ.id}`} className="hidden" checked={answers[currentQ.id] === idx.toString()} onChange={() => handleAnswerSelect(idx)} />
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 text-xs font-bold transition-colors ${answers[currentQ.id] === idx.toString() ? 'bg-blue-500 border-blue-500 text-white' : 'border-gray-300 text-gray-400'}`}>{String.fromCharCode(65 + idx)}</div>
                      <span className="text-gray-700 font-medium">{opt.option_text}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="p-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50 rounded-b-lg">
                <div className="flex gap-2">
                  <button onClick={handleMarkForReview} className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded text-xs font-bold hover:bg-gray-100 flex items-center gap-2 shadow-sm"><Flag size={14} className="text-orange-500" />MARK FOR REVIEW & NEXT</button>
                  <button onClick={handleClear} className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded text-xs font-bold hover:bg-gray-100 flex items-center gap-2 shadow-sm"><RotateCcw size={14} className="text-gray-400" />CLEAR RESPONSE</button>
                </div>
                <button onClick={handleSaveAndNext} className="px-8 py-2 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 transition-colors shadow-md shadow-blue-100">SAVE & NEXT</button>
              </div>
            </div>
            <div className="mt-4 flex justify-between">
              <button onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))} disabled={currentIdx === 0} className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-blue-600 disabled:opacity-30 transition-colors"><ChevronLeft size={16} /> PREVIOUS</button>
              <button onClick={() => setCurrentIdx(prev => Math.min(test.questions.length - 1, prev + 1))} disabled={currentIdx === test.questions.length - 1} className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-blue-600 disabled:opacity-30 transition-colors">NEXT <ChevronRight size={16} /></button>
            </div>
          </div>
        </div>

        <aside className="w-80 bg-white border-l border-gray-200 flex flex-col shrink-0">
          <div className="p-4 bg-gray-50 border-b border-gray-200">
             <div className="flex items-center gap-2 text-gray-700 mb-4">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">U</div>
                <div className="overflow-hidden"><p className="text-xs font-bold truncate">Candidate User</p><p className="text-[10px] text-gray-500">ID: OIR-2024-X</p></div>
             </div>
             <div className="grid grid-cols-2 gap-x-2 gap-y-2">
                <div className="flex items-center gap-1.5 text-[9px] font-bold text-gray-500"><div className="w-4 h-4 bg-green-500 rounded-sm"></div> ANSWERED</div>
                <div className="flex items-center gap-1.5 text-[9px] font-bold text-gray-500"><div className="w-4 h-4 bg-red-500 rounded-sm"></div> NOT ANSWERED</div>
                <div className="flex items-center gap-1.5 text-[9px] font-bold text-gray-500"><div className="w-4 h-4 bg-purple-500 rounded-sm"></div> MARKED</div>
                <div className="flex items-center gap-1.5 text-[9px] font-bold text-gray-500"><div className="w-4 h-4 bg-white border border-gray-300 rounded-sm"></div> NOT VISITED</div>
             </div>
          </div>
          <div className="flex-grow p-4 overflow-y-auto">
            <h3 className="text-xs font-bold text-gray-600 mb-4 flex items-center gap-2"><LayoutGrid size={14} /> QUESTION PALETTE</h3>
            <div className="grid grid-cols-5 gap-2">
              {test.questions.map((q, i) => {
                let bgColor = 'bg-white border-gray-300 text-gray-500';
                if (status[q.id] === 'marked') {
                    bgColor = 'bg-purple-500 border-purple-500 text-white';
                } else if (status[q.id] === 'answered') {
                    bgColor = 'bg-green-500 border-green-500 text-white';
                } else if (status[q.id] === 'visited') {
                    bgColor = 'bg-red-500 border-red-500 text-white';
                }
                return (<button key={q.id} onClick={() => setCurrentIdx(i)} className={`w-10 h-10 rounded-t-lg rounded-br-3xl flex items-center justify-center text-[11px] font-bold border transition-all ${currentIdx === i ? 'ring-2 ring-blue-400 ring-offset-2' : ''} ${bgColor}`}>{i + 1}</button>);
              })}
            </div>
          </div>
          <div className="p-4 border-t border-gray-200 grid grid-cols-1 gap-2"><button onClick={() => setShowSummary(true)} className="w-full bg-blue-600 text-white py-2 rounded font-bold text-xs hover:bg-blue-700 transition-colors">FINISH TEST</button></div>
        </aside>
      </div>

      {showSummary && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in duration-200">
            <div className="bg-blue-600 p-6 text-white text-center"><h3 className="text-xl font-black mb-1">Final Submission</h3><p className="text-blue-100 text-sm">Review your test summary before finishing.</p></div>
            <div className="p-8">
               <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-4 bg-green-50 rounded-xl text-center border border-green-100"><p className="text-[10px] font-bold text-green-600 uppercase mb-1">Answered</p><p className="text-2xl font-black text-green-700">{Object.values(status).filter(s => s === 'answered').length}</p></div>
                  <div className="p-4 bg-purple-50 rounded-xl text-center border border-purple-100"><p className="text-[10px] font-bold text-purple-600 uppercase mb-1">Marked</p><p className="text-2xl font-black text-purple-700">{Object.values(status).filter(s => s === 'marked').length}</p></div>
                  <div className="p-4 bg-red-50 rounded-xl text-center border border-red-100"><p className="text-[10px] font-bold text-red-600 uppercase mb-1">Not Answered</p><p className="text-2xl font-black text-red-700">{test.questions.length - Object.values(status).filter(s => s === 'answered').length - Object.values(status).filter(s => s === 'marked').length}</p></div>
                  <div className="p-4 bg-gray-50 rounded-xl text-center border border-gray-100"><p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Total</p><p className="text-2xl font-black text-gray-700">{test.questions.length}</p></div>
               </div>
               <div className="flex gap-4">
                  <button onClick={() => setShowSummary(false)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all">RESUME TEST</button>
                  <button onClick={handleSubmit} disabled={submitMutation.isPending} className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">{submitMutation.isPending ? 'SUBMITTING...' : 'FINISH'}</button>
               </div>
            </div>
          </div>
        </div>
      )}
      <ProctoringSystem 
        onViolationLimitReached={() => {
          alert("Maximum violations reached. Your test is being submitted automatically.");
          handleSubmit();
        }} 
      />
    </div>
  );
};

export default TakeOirTest;

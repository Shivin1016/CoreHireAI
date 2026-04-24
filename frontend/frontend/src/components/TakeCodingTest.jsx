import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { Code2, Play, Send, CheckCircle2, AlertCircle, Clock, ChevronLeft, LayoutGrid, Terminal, ShieldCheck, ShieldAlert } from 'lucide-react';
import ProctoringSystem from './ProctoringSystem';

const API_BASE = 'http://localhost:8000/coding';

const LANGUAGES = [
  { id: 71, pistonName: 'python', version: '3.10.0', name: 'Python (3.10.0)', default: 'import sys\n\ndef solution():\n    # Read from stdin\n    # input_data = sys.stdin.read().strip()\n    # print(input_data[::-1])\n    pass\n\nif __name__ == "__main__":\n    solution()' },
  { id: 63, pistonName: 'javascript', version: '18.15.0', name: 'JavaScript (Node.js 18.15.0)', default: 'const fs = require("fs");\n\nfunction solution() {\n    // const input = fs.readFileSync(0, "utf8").trim();\n    // console.log(input.split("").reverse().join(""));\n}\n\nsolution();' },
  { id: 62, pistonName: 'java', version: '17.0.0', name: 'Java (OpenJDK 17)', default: 'import java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your code here\n    }\n}' },
  { id: 54, pistonName: 'cpp', version: '10.2.0', name: 'C++ (GCC 10.2.0)', default: '#include <iostream>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s;\n    // while(cin >> s) { reverse(s.begin(), s.end()); cout << s << endl; }\n    return 0;\n}' }
];

const TakeCodingTest = () => {
  const { problemId } = useParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(LANGUAGES[0].default);
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);

  const { data: problem, isLoading, error } = useQuery({
    queryKey: ['codingProblem', problemId],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/problems/${problemId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    }
  });

  const submitMutation = useMutation({
    mutationFn: (data) => axios.post(`${API_BASE}/submit`, data, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    }),
    onSuccess: (data) => {
      setSubmissionResult(data.data);
      setIsSubmitting(false);
    },
  });

  const handleRunSamples = async () => {
    setIsRunning(true);
    setOutput('Running against Public Sample Cases...');
    
    try {
      const response = await axios.post(`${API_BASE}/compile`, {
        language: language.pistonName,
        version: language.version,
        code: code,
        stdin: problem.sample_input
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      const result = response.data;
      let consoleOutput = `[PUBLIC SAMPLE CASE]\nInput: ${problem.sample_input}\nExpected: ${problem.sample_output}\n\n`;
      consoleOutput += `> STDOUT:\n${result.stdout || '(no output)'}\n`;
      if (result.stderr) consoleOutput += `\n> STDERR:\n${result.stderr}`;
      
      const isMatch = result.stdout?.trim() === problem.sample_output?.trim();
      consoleOutput += `\n\nRESULT: ${isMatch ? '✅ PASSED' : '❌ FAILED'}`;
      
      setOutput(consoleOutput);
    } catch (err) {
      setOutput(`Error: ${err.response?.data?.detail || 'Compiler error'}`);
    } finally {
      setIsRunning(false);
    }
  };

  if (isLoading) return <div className="flex items-center justify-center h-screen bg-[#0f172a] text-blue-400 font-bold animate-pulse">Loading Environment...</div>;
  if (error) return <div className="h-screen bg-[#0f172a] flex items-center justify-center text-red-500 font-bold">Error loading problem.</div>;

  if (submissionResult) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6">
        <div className="bg-white rounded-[2.5rem] p-12 max-w-xl w-full text-center shadow-2xl">
          <div className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${submissionResult.status === 'Accepted' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
            {submissionResult.status === 'Accepted' ? <CheckCircle2 size={40} /> : <AlertCircle size={40} />}
          </div>
          <h2 className="text-3xl font-black text-gray-900 mb-2">Evaluation Complete</h2>
          <p className="text-gray-500 mb-8">Hidden test cases have been evaluated securely.</p>
          
          <div className="grid grid-cols-2 gap-4 mb-10">
             <div className="bg-slate-50 p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Final Status</p>
                <p className={`text-lg font-black uppercase ${submissionResult.status === 'Accepted' ? 'text-green-600' : 'text-red-600'}`}>{submissionResult.status}</p>
             </div>
             <div className="bg-slate-50 p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Accuracy Score</p>
                <p className="text-lg font-black text-blue-600">{submissionResult.score}%</p>
             </div>
          </div>
          <button onClick={() => navigate('/my-applications')} className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold transition-all shadow-lg shadow-blue-100">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#0f172a] text-slate-300 flex flex-col font-mono overflow-hidden">
      <header className="h-14 bg-[#1e293b] border-b border-slate-800 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="text-slate-500 hover:text-white transition-colors"><ChevronLeft size={20} /></button>
          <div className="h-6 w-px bg-slate-700"></div>
          <h1 className="text-sm font-bold text-white flex items-center gap-2"><Code2 size={16} className="text-blue-400" /> {problem.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <select value={language.id} onChange={(e) => { const lang = LANGUAGES.find(l => l.id === parseInt(e.target.value)); setLanguage(lang); setCode(lang.default); }} className="bg-[#0f172a] border border-slate-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg outline-none cursor-pointer">
            {LANGUAGES.map(lang => <option key={lang.id} value={lang.id}>{lang.name}</option>)}
          </select>
          <button onClick={() => { setIsSubmitting(true); submitMutation.mutate({ problem_id: parseInt(problemId), code, language_id: language.id }); }} disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-1.5 rounded-lg text-[10px] font-black transition-all shadow-lg shadow-blue-900/20 disabled:opacity-50 flex items-center gap-2">
            {isSubmitting ? <Clock size={14} className="animate-spin" /> : <Send size={14} />} SUBMIT FINAL
          </button>
        </div>
      </header>

      <div className="flex-grow flex overflow-hidden">
        <div className="w-1/3 border-r border-slate-800 flex flex-col bg-[#0f172a]">
          <div className="p-6 overflow-y-auto flex-grow scrollbar-hide">
            <div className="flex items-center gap-2 text-blue-400 mb-4 font-black text-xs uppercase tracking-widest"><Terminal size={14}/> Problem</div>
            <p className="text-slate-300 text-sm leading-relaxed mb-8">{problem.description}</p>
            
            <div className="space-y-6">
              <div className="bg-[#1e293b]/40 p-4 rounded-xl border border-slate-800/50 relative">
                <span className="absolute -top-2 left-4 bg-blue-600 text-[8px] font-black px-2 py-0.5 rounded uppercase">Public Sample</span>
                <h4 className="text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Input</h4>
                <pre className="text-xs text-blue-100 font-mono whitespace-pre-wrap">{problem.sample_input}</pre>
                <h4 className="text-[10px] font-bold text-slate-500 mt-4 mb-2 uppercase tracking-widest">Expected Output</h4>
                <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">{problem.sample_output}</pre>
              </div>
            </div>
          </div>
          <div className="p-4 border-t border-slate-800 bg-[#1e293b]/20">
             <div className="flex items-center gap-3 text-amber-500 bg-amber-500/5 p-3 rounded-xl border border-amber-500/10">
                <ShieldCheck size={20} className="shrink-0" />
                <p className="text-[8px] font-bold leading-tight uppercase tracking-widest">Private Test Cases: Enabled. Evaluation will occur after final submission.</p>
             </div>
          </div>
        </div>

        <div className="flex-grow flex flex-col bg-[#020617]">
          <div className="flex-grow p-4 relative flex flex-col">
            <textarea value={code} onChange={(e) => setCode(e.target.value)} className="flex-grow bg-[#0f172a]/40 text-blue-50 text-sm font-mono p-6 outline-none resize-none rounded-2xl border border-slate-800/50 focus:border-blue-500/30 transition-all" spellCheck="false" />
          </div>
          <div className="h-1/3 border-t border-slate-800 bg-[#0f172a] p-4 flex flex-col">
            <div className="flex items-center justify-between mb-4 px-2">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest"><LayoutGrid size={14} /> Console</div>
              <button onClick={handleRunSamples} disabled={isRunning} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-2">
                {isRunning ? <Clock size={12} className="animate-spin" /> : <Play size={12} />} RUN SAMPLES
              </button>
            </div>
            <pre className="flex-grow bg-black/40 rounded-xl p-4 font-mono text-[11px] text-slate-400 overflow-y-auto whitespace-pre-wrap border border-slate-800/30">
              {output || 'Click "Run Samples" to test against the public case.'}
            </pre>
          </div>
        </div>
      </div>
      <ProctoringSystem 
        onViolationLimitReached={() => {
          alert("Maximum violations reached. Your test is being submitted automatically.");
          setIsSubmitting(true);
          submitMutation.mutate({ problem_id: parseInt(problemId), code, language_id: language.id });
        }} 
      />
    </div>
  );
};

export default TakeCodingTest;

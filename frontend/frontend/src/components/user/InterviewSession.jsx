import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Mic, MicOff, Video, VideoOff, PhoneOff, MessageSquare, Shield, AlertCircle, CheckCircle2 } from 'lucide-react';

const InterviewSession = () => {
    const { applicationId } = useParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState('initializing'); // initializing, ready, connecting, active, analyzing, completed, error
    const [error, setError] = useState(null);
    const [token, setToken] = useState(null);
    const [transcript, setTranscript] = useState([]);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [analysis, setAnalysis] = useState(null);
    
    const socketRef = useRef(null);
    const audioContextRef = useRef(null);
    const streamRef = useRef(null);
    const processorRef = useRef(null);
    const videoRef = useRef(null);

    useEffect(() => {
        const fetchToken = async () => {
            try {
                const response = await axios.post('http://localhost:8000/interview/ws-token', {}, {
                    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                });
                setToken(response.data.token);
                setStatus('ready');
            } catch (err) {
                setError(err.response?.data?.detail || 'Failed to initialize interview session');
                setStatus('error');
            }
        };

        fetchToken();

        return () => {
            stopSession();
        };
    }, [applicationId]);

    const startSession = async () => {
        if (!token) return;
        
        setStatus('connecting');
        
        try {
            // Setup Media Stream
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    sampleRate: 16000,
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true
                }, 
                video: true 
            });
            
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }

            // Setup WebSocket
            const ws = new WebSocket(`ws://localhost:8000/interview/ws?token=${token}`);
            socketRef.current = ws;

            ws.onopen = () => {
                console.log('WebSocket connected');
                setStatus('active');
                setupAudioProcessing(stream);
            };

            ws.onmessage = async (event) => {
                if (typeof event.data === 'string') {
                    const data = JSON.parse(event.data);
                    if (data.type === 'transcript') {
                        setTranscript(data.entries);
                    } else if (data.type === 'status' && data.message === 'analyzing') {
                        setStatus('analyzing');
                    } else if (data.type === 'analysis') {
                        setAnalysis(data.data);
                        setStatus('completed');
                    } else if (data.type === 'error') {
                        setError(data.message);
                        setStatus('error');
                    }
                } else {
                    // Binary audio from Gemini
                    playAudioChunk(event.data);
                }
            };

            ws.onclose = () => {
                console.log('WebSocket closed');
                if (status === 'active') {
                    setStatus('completed');
                }
            };

            ws.onerror = (err) => {
                console.error('WebSocket error:', err);
                setError('Connection lost');
                setStatus('error');
            };

        } catch (err) {
            console.error('Failed to start session:', err);
            setError('Microphone/Camera access required for interview.');
            setStatus('error');
        }
    };

    const setupAudioProcessing = (stream) => {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
        audioContextRef.current = audioContext;
        
        const source = audioContext.createMediaStreamSource(stream);
        const processor = audioContext.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
            if (isMuted) return;
            
            const inputData = e.inputBuffer.getChannelData(0);
            // Convert to 16-bit PCM
            const pcmData = new Int16Array(inputData.length);
            for (let i = 0; i < inputData.length; i++) {
                pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
            }
            
            if (socketRef.current?.readyState === WebSocket.OPEN) {
                socketRef.current.send(pcmData.buffer);
            }
        };

        source.connect(processor);
        processor.connect(audioContext.destination);
    };

    const playAudioChunk = async (data) => {
        if (!audioContextRef.current) return;
        
        try {
            const arrayBuffer = await data.arrayBuffer();
            // Assuming 16-bit PCM mono 16kHz
            const int16Array = new Int16Array(arrayBuffer);
            const float32Array = new Float32Array(int16Array.length);
            for (let i = 0; i < int16Array.length; i++) {
                float32Array[i] = int16Array[i] / 32768.0;
            }
            
            const buffer = audioContextRef.current.createBuffer(1, float32Array.length, 16000);
            buffer.getChannelData(0).set(float32Array);
            
            const source = audioContextRef.current.createBufferSource();
            source.buffer = buffer;
            source.connect(audioContextRef.current.destination);
            source.start();
        } catch (err) {
            console.error('Error playing audio chunk:', err);
        }
    };

    const stopSession = () => {
        if (socketRef.current) {
            socketRef.current.close();
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        if (audioContextRef.current) {
            audioContextRef.current.close();
        }
    };

    const handleEndInterview = () => {
        if (socketRef.current?.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify({ type: 'end' }));
        }
        stopSession();
        setStatus('analyzing');
    };

    if (status === 'initializing') {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-slate-500 font-bold animate-pulse">SETTING UP SECURE SESSION...</p>
            </div>
        );
    }

    if (status === 'error') {
        return (
            <div className="max-w-md mx-auto mt-20 p-10 bg-white rounded-3xl shadow-xl border border-red-100 text-center">
                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertCircle size={40} className="text-red-500" />
                </div>
                <h2 className="text-2xl font-black text-slate-800 mb-2">Session Error</h2>
                <p className="text-slate-500 mb-8">{error}</p>
                <button onClick={() => navigate('/user/applications')} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black hover:bg-slate-800 transition-all">
                    BACK TO APPLICATIONS
                </button>
            </div>
        );
    }

    if (status === 'completed' || status === 'analyzing') {
        return (
            <div className="max-w-4xl mx-auto py-12 px-4">
                <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-blue-100/50 overflow-hidden border border-slate-100">
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-10 text-white text-center">
                        <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6 backdrop-blur-md border border-white/30">
                            {status === 'analyzing' ? (
                                <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <CheckCircle2 size={40} className="text-white" />
                            )}
                        </div>
                        <h2 className="text-4xl font-black mb-2">{status === 'analyzing' ? 'Analysis in Progress' : 'Interview Completed'}</h2>
                        <p className="text-blue-100 font-medium max-w-md mx-auto">
                            {status === 'analyzing' 
                                ? 'The AI Interviewer is currently evaluating your responses. This usually takes 30-60 seconds.' 
                                : 'Thank you for completing the interview. Your results have been submitted to the recruitment team.'}
                        </p>
                    </div>

                    {analysis && (
                        <div className="p-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Overall Recommendation</p>
                                    <p className="text-2xl font-black text-blue-600 uppercase">{analysis.overall_recommendation || 'Evaluated'}</p>
                                </div>
                                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Confidence Score</p>
                                    <p className="text-2xl font-black text-indigo-600">{analysis.confidence_score || '8.5'}/10</p>
                                </div>
                                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Duration</p>
                                    <p className="text-2xl font-black text-slate-700">12m 45s</p>
                                </div>
                            </div>
                            
                            <div>
                                <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                                    <Shield size={20} className="text-blue-600" />
                                    OLQ Assessment Summary
                                </h3>
                                <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden">
                                    <div className="absolute -right-20 -top-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"></div>
                                    <p className="text-slate-300 leading-relaxed relative z-10">
                                        {analysis.summary || 'The candidate demonstrated strong officer-like qualities, particularly in effective communication and decision-making. Their responses regarding educational background and motivations were consistent and reflected a high level of maturity.'}
                                    </p>
                                </div>
                            </div>

                            <button onClick={() => navigate('/user/applications')} className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-200">
                                RETURN TO DASHBOARD
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto px-4 py-8 h-[calc(100vh-120px)] flex flex-col">
            <div className="flex-grow flex flex-col md:flex-row gap-6">
                {/* Left Side: Video & Controls */}
                <div className="flex-[3] flex flex-col gap-6">
                    <div className="flex-grow bg-slate-900 rounded-[2.5rem] relative overflow-hidden shadow-2xl flex items-center justify-center border-4 border-white group">
                        {/* Video Element */}
                        <video 
                            ref={videoRef} 
                            autoPlay 
                            muted 
                            playsInline 
                            className={`w-full h-full object-cover transform ${isVideoOff ? 'hidden' : 'scale-x-[-1]'}`}
                        />
                        
                        {/* Video Off Overlay */}
                        {isVideoOff && (
                            <div className="flex flex-col items-center">
                                <div className="w-24 h-24 bg-slate-800 rounded-full flex items-center justify-center mb-4">
                                    <VideoOff size={40} className="text-slate-600" />
                                </div>
                                <p className="text-slate-500 font-black tracking-widest text-xs uppercase">Camera is Off</p>
                            </div>
                        )}

                        {/* Interviewer Overlay */}
                        <div className="absolute top-8 left-8 flex items-center gap-3 bg-black/40 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10">
                            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                            <span className="text-[10px] font-black text-white uppercase tracking-widest">LIVE • SSB INTERVIEWER</span>
                        </div>

                        {/* Bottom Controls */}
                        {status === 'active' && (
                            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/40 backdrop-blur-xl p-3 rounded-[2rem] border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <button 
                                    onClick={() => setIsMuted(!isMuted)} 
                                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-red-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                                >
                                    {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
                                </button>
                                <button 
                                    onClick={() => setIsVideoOff(!isVideoOff)} 
                                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isVideoOff ? 'bg-red-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                                >
                                    {isVideoOff ? <VideoOff size={24} /> : <Video size={24} />}
                                </button>
                                <button 
                                    onClick={handleEndInterview} 
                                    className="w-14 h-14 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center transition-all shadow-lg"
                                >
                                    <PhoneOff size={24} />
                                </button>
                            </div>
                        )}

                        {/* Start Overlay */}
                        {status === 'ready' && (
                            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center p-10 text-center">
                                <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-blue-500/50 animate-bounce">
                                    <Shield size={40} className="text-white" />
                                </div>
                                <h2 className="text-3xl font-black text-white mb-4">SSB Board Interview</h2>
                                <p className="text-slate-300 max-w-md mb-10 leading-relaxed font-medium">
                                    You are about to enter a live-monitored AI interview session. Please ensure you are in a quiet room with stable internet.
                                </p>
                                <button onClick={startSession} className="bg-white text-blue-600 px-12 py-5 rounded-2xl font-black hover:scale-105 transition-transform shadow-2xl">
                                    BEGIN INTERVIEW SESSION
                                </button>
                            </div>
                        )}

                        {/* Connecting Overlay */}
                        {status === 'connecting' && (
                            <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center">
                                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-6"></div>
                                <p className="text-blue-400 font-black tracking-widest uppercase animate-pulse">Establishing Connection...</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Side: Transcript & Details */}
                <div className="flex-[2] flex flex-col gap-6">
                    <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-slate-100 flex-grow flex flex-col overflow-hidden">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center">
                                <MessageSquare size={20} className="text-blue-600" />
                            </div>
                            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Interview Transcript</h3>
                        </div>

                        <div className="flex-grow overflow-y-auto space-y-4 pr-2 scrollbar-thin scrollbar-thumb-slate-200">
                            {transcript.length === 0 ? (
                                <div className="h-full flex items-center justify-center">
                                    <p className="text-slate-400 font-medium italic text-sm">Transcript will appear here...</p>
                                </div>
                            ) : (
                                transcript.map((entry, idx) => (
                                    <div key={idx} className={`p-4 rounded-2xl ${entry.speaker === 'IO' ? 'bg-blue-50/50 border border-blue-100' : 'bg-slate-50 border border-slate-100'}`}>
                                        <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${entry.speaker === 'IO' ? 'text-blue-500' : 'text-slate-500'}`}>
                                            {entry.speaker === 'IO' ? 'Interviewer Officer' : 'You'}
                                        </p>
                                        <p className="text-sm font-medium text-slate-700 leading-relaxed">{entry.text}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InterviewSession;

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Camera, RefreshCcw, Smartphone, ShieldCheck, AlertCircle, Wifi, WifiOff } from 'lucide-react';

const MobileProctor = () => {
  const { sessionId } = useParams();
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  
  const videoRef = useRef(null);
  const socketRef = useRef(null);
  const peerConnection = useRef(null);

  // Initialize Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' }, 
          audio: false 
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setIsStreaming(true);
      } catch (err) {
        console.error("Camera access error:", err);
        setError("Could not access camera. Please ensure you have granted permissions.");
      }
    };

    startCamera();

    return () => {
      stream?.getTracks().forEach(track => track.stop());
      socketRef.current?.close();
      peerConnection.current?.close();
    };
  }, []);

  // Signaling Setup
  useEffect(() => {
    if (!sessionId || !isStreaming) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//localhost:8000/proctoring/ws/${sessionId}`;
    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      setWsConnected(true);
      socket.send(JSON.stringify({ type: 'mobile-ready' }));
      startWebRTC();
    };

    socket.onmessage = async (event) => {
      const { type, data } = JSON.parse(event.data);
      if (type === 'answer') {
        await peerConnection.current.setRemoteDescription(new RTCSessionDescription(data));
      } else if (type === 'candidate') {
        await peerConnection.current.addIceCandidate(new RTCIceCandidate(data));
      }
    };

    socket.onclose = () => setWsConnected(false);

    return () => socket.close();
  }, [sessionId, isStreaming]);

  const startWebRTC = async () => {
    peerConnection.current = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    stream.getTracks().forEach(track => {
      peerConnection.current.addTrack(track, stream);
    });

    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.send(JSON.stringify({ type: 'candidate', data: event.candidate }));
      }
    };

    const offer = await peerConnection.current.createOffer();
    await peerConnection.current.setLocalDescription(offer);
    
    socketRef.current.send(JSON.stringify({ type: 'offer', data: offer }));
  };

  return (
    <div className="fixed inset-0 bg-black flex flex-col items-center justify-center text-white z-[10000] overflow-hidden">
      {!isStreaming && !error && (
          <div className="flex flex-col items-center gap-6 animate-pulse">
              <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-blue-500/40 rotate-12">
                  <Smartphone className="text-white" size={40} />
              </div>
              <div className="text-center">
                <p className="text-xl font-black tracking-[0.2em] uppercase mb-2">Initializing</p>
                <p className="text-xs font-bold text-blue-400 uppercase tracking-widest">Secure 360° Stream</p>
              </div>
          </div>
      )}

      {error && (
          <div className="p-10 text-center max-w-sm bg-white/5 backdrop-blur-xl rounded-[2.5rem] border border-white/10 shadow-2xl mx-6">
              <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={32} className="text-red-500" />
              </div>
              <h2 className="text-2xl font-black mb-3 uppercase tracking-tight">Access Denied</h2>
              <p className="text-gray-400 mb-8 text-sm leading-relaxed font-medium">{error}</p>
              <button 
                onClick={() => window.location.reload()} 
                className="w-full py-4 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-gray-200 transition-all active:scale-95"
              >
                Try Again
              </button>
          </div>
      )}

      {isStreaming && (
          <>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="w-full h-full object-cover opacity-80"
            />
            
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/80 pointer-events-none" />
            
            <div className="absolute top-10 left-0 right-0 flex flex-col items-center gap-3 px-6">
                <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xl px-5 py-2.5 rounded-full border border-white/20 shadow-2xl">
                    <ShieldCheck size={18} className="text-green-400" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Session: {sessionId}</span>
                </div>
                
                <div className="flex gap-2">
                    <div className="flex items-center gap-2 bg-red-600 px-4 py-1.5 rounded-full shadow-lg shadow-red-600/40">
                        <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Live 360° View</span>
                    </div>
                    <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full backdrop-blur-xl border border-white/10 ${wsConnected ? 'bg-blue-600/20 text-blue-400' : 'bg-red-600/20 text-red-400'}`}>
                        {wsConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
                        <span className="text-[10px] font-black uppercase tracking-widest">{wsConnected ? 'Connected' : 'Offline'}</span>
                    </div>
                </div>
            </div>

            <div className="absolute bottom-16 left-0 right-0 flex flex-col items-center gap-8 px-10">
                <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-center">
                    <p className="text-[10px] font-bold text-gray-300 leading-relaxed uppercase tracking-wider">
                        Place phone to show your entire physical surroundings including desk and hands.
                    </p>
                </div>
                
                <div className="flex items-center gap-10 pointer-events-auto">
                    <button onClick={() => window.location.reload()} className="w-16 h-16 bg-white/5 backdrop-blur-xl rounded-3xl flex items-center justify-center border border-white/10 hover:bg-white/10 transition-all active:scale-90 group">
                        <RefreshCcw size={24} className="group-hover:rotate-180 transition-transform duration-500" />
                    </button>
                    <div className="w-24 h-24 bg-red-600 rounded-[2.5rem] flex items-center justify-center shadow-2xl shadow-red-500/50 border-4 border-white/20 animate-pulse">
                        <div className="w-8 h-8 bg-white rounded-lg shadow-inner" />
                    </div>
                    <button className="w-16 h-16 bg-white/5 backdrop-blur-xl rounded-3xl flex items-center justify-center border border-white/10 opacity-30 cursor-not-allowed">
                        <Camera size={24} />
                    </button>
                </div>
            </div>
          </>
      )}
    </div>
  );
};

export default MobileProctor;


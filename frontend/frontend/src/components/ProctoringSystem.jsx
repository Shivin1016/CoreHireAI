import React, { useState, useEffect, useRef } from 'react';
import { Camera, Monitor, Smartphone, AlertTriangle, Shield, CheckCircle, Wifi, WifiOff } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import useProctoring from '../hooks/useProctoring';

const ProctoringSystem = ({ onViolationLimitReached, maxViolations = 10 }) => {
  const [sessionId] = useState(Math.random().toString(36).substring(7));
  const [webcamStream, setWebcamStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMobileConnected, setIsMobileConnected] = useState(false);
  
  const videoRef = useRef(null);
  const screenRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnection = useRef(null);

  const { 
    violations, 
    isFullscreen, 
    requestFullscreen, 
    wsConnected, 
    lastSignal, 
    sendSignal,
    addViolation 
  } = useProctoring((v, count) => {
    if (count >= maxViolations) {
      onViolationLimitReached?.();
    }
  }, sessionId);

  // Initialize local streams
  useEffect(() => {
    const initWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setWebcamStream(stream);
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        console.error("Webcam access error:", err);
        addViolation('Hardware', 'Could not access webcam');
      }
    };
    initWebcam();

    return () => {
      webcamStream?.getTracks().forEach(t => t.stop());
      screenStream?.getTracks().forEach(t => t.stop());
    };
  }, []);

  const requestScreenShare = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      setScreenStream(stream);
      if (screenRef.current) screenRef.current.srcObject = stream;
      
      stream.getVideoTracks()[0].onended = () => {
        addViolation('Screen Share', 'Screen sharing was stopped');
        setScreenStream(null);
      };
    } catch (err) {
      addViolation('Screen Share', 'Screen sharing permission denied');
    }
  };

  // WebRTC Logic
  useEffect(() => {
    if (!lastSignal) return;

    const handleSignal = async () => {
      const { type, data } = lastSignal;

      if (type === 'offer') {
        await handleOffer(data);
      } else if (type === 'candidate') {
        if (peerConnection.current) {
          await peerConnection.current.addIceCandidate(new RTCIceCandidate(data));
        }
      } else if (type === 'mobile-ready') {
        setIsMobileConnected(true);
      }
    };

    handleSignal();
  }, [lastSignal]);

  const handleOffer = async (offer) => {
    peerConnection.current = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({ type: 'candidate', data: event.candidate });
      }
    };

    peerConnection.current.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    await peerConnection.current.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerConnection.current.createAnswer();
    await peerConnection.current.setLocalDescription(answer);
    
    sendSignal({ type: 'answer', data: answer });
  };

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-4 pointer-events-none">
      {/* Status Indicators */}
      <div className="flex flex-col gap-2 pointer-events-auto">
        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border bg-white/90 backdrop-blur-md shadow-lg transition-all ${webcamStream ? 'border-green-200 text-green-700' : 'border-red-200 text-red-700'}`}>
            <Camera size={14} />
            <span className="text-[10px] font-black uppercase tracking-wider">Webcam: {webcamStream ? 'Active' : 'Inactive'}</span>
        </div>

        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border bg-white/90 backdrop-blur-md shadow-lg transition-all ${screenStream ? 'border-green-200 text-green-700' : 'border-red-200 text-red-700'}`}>
            <Monitor size={14} />
            <span className="text-[10px] font-black uppercase tracking-wider">Screen: {screenStream ? 'Sharing' : 'Off'}</span>
            {!screenStream && (
                <button onClick={requestScreenShare} className="ml-2 bg-blue-600 text-white px-2 py-0.5 rounded text-[8px] font-bold hover:bg-blue-700 transition-colors">START</button>
            )}
        </div>

        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border bg-white/90 backdrop-blur-md shadow-lg transition-all ${isMobileConnected ? 'border-green-200 text-green-700' : 'border-amber-200 text-amber-700'}`}>
            <Smartphone size={14} />
            <span className="text-[10px] font-black uppercase tracking-wider">Mobile 360°: {isMobileConnected ? (remoteStream ? 'Streaming' : 'Connected') : 'Waiting...'}</span>
            {isMobileConnected && <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse ml-1" />}
        </div>

        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border bg-white/90 backdrop-blur-md shadow-lg transition-all ${wsConnected ? 'border-blue-200 text-blue-700' : 'border-red-200 text-red-700'}`}>
            {wsConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
            <span className="text-[10px] font-black uppercase tracking-wider">Signaling: {wsConnected ? 'Live' : 'Disconnected'}</span>
        </div>
      </div>

      {/* Video Feeds Overlay */}
      <div className="flex gap-4 items-end pointer-events-auto">
         {/* Violations Log */}
         {violations.length > 0 && (
             <div className="w-64 max-h-64 overflow-y-auto bg-white/95 backdrop-blur-md rounded-2xl border border-red-100 shadow-2xl p-4 flex flex-col gap-2">
                 <div className="flex items-center justify-between mb-1 border-b border-red-50 pb-2">
                    <div className="flex items-center gap-2 text-red-600">
                        <AlertTriangle size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Violations ({violations.length}/{maxViolations})</span>
                    </div>
                 </div>
                 <div className="flex flex-col gap-2">
                    {violations.map(v => (
                        <div key={v.id} className="text-[10px] bg-red-50/50 text-red-700 p-2 rounded-lg border border-red-100/50 animate-in slide-in-from-right duration-300">
                            <div className="flex justify-between items-start mb-1">
                                <span className="font-bold uppercase text-[8px] opacity-70">{v.type}</span>
                                <span className="text-[8px] font-medium">{v.time}</span>
                            </div>
                            <p className="leading-tight">{v.message}</p>
                        </div>
                    ))}
                 </div>
             </div>
         )}

         {/* Mini Video Feeds Stack */}
         <div className="flex flex-col gap-3">
            {/* Screen Share Preview */}
            {screenStream && (
                <div className="w-48 h-28 bg-black rounded-2xl overflow-hidden border-2 border-white shadow-2xl ring-4 ring-blue-500/10 animate-in zoom-in duration-300">
                    <video ref={screenRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2 py-1 rounded-full border border-white/20">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                        <span className="text-[8px] font-black text-white uppercase tracking-tighter">Screen</span>
                    </div>
                </div>
            )}

            {/* Mobile 360 Feed */}
            {remoteStream && (
                <div className="w-48 h-32 bg-black rounded-2xl overflow-hidden border-2 border-white shadow-2xl ring-4 ring-purple-500/10 animate-in zoom-in duration-300">
                    <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2 py-1 rounded-full border border-white/20">
                        <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse" />
                        <span className="text-[8px] font-black text-white uppercase tracking-tighter">360° Mobile</span>
                    </div>
                </div>
            )}

            {/* Webcam Feed */}
            <div className="w-48 h-32 bg-black rounded-2xl overflow-hidden border-2 border-white shadow-2xl ring-4 ring-blue-500/10">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2 py-1 rounded-full border border-white/20">
                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-[8px] font-black text-white uppercase tracking-tighter">Candidate</span>
                </div>
            </div>
         </div>
      </div>

      {/* QR Code Modal */}
      {!isMobileConnected && (
          <div className="pointer-events-auto bg-white/95 backdrop-blur-xl p-5 rounded-[2rem] border border-gray-100 shadow-2xl w-52 flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-4 text-center">
                <p className="text-[10px] font-black text-gray-800 uppercase tracking-widest mb-1">360° Monitoring</p>
                <p className="text-[8px] font-bold text-gray-400 uppercase leading-none">Scan to connect mobile</p>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-inner mb-4">
                <QRCodeSVG value={`${window.location.origin}/proctor/mobile/${sessionId}`} size={130} level="H" />
              </div>
              <div className="flex items-center gap-2 text-[9px] font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full border border-blue-100">
                  <Smartphone size={10} />
                  <span className="tracking-wider uppercase">Session: {sessionId}</span>
              </div>
          </div>
      )}
    </div>
  );
};

export default ProctoringSystem;


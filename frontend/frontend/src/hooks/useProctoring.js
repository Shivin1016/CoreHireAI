import { useState, useEffect, useCallback, useRef } from 'react';

const useProctoring = (onViolation, sessionId) => {
  const [violations, setViolations] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [lastSignal, setLastSignal] = useState(null);
  const socketRef = useRef(null);

  const addViolation = useCallback((type, message) => {
    const newViolation = {
      id: Date.now(),
      type,
      message,
      time: new Date().toLocaleTimeString()
    };
    
    setViolations(prev => {
      const updated = [newViolation, ...prev];
      if (onViolation) onViolation(newViolation, updated.length);
      return updated;
    });

    // Optionally send violation to server via WS
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'violation',
        data: newViolation
      }));
    }
  }, [onViolation]);

  // WebSocket signaling
  useEffect(() => {
    if (!sessionId) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//localhost:8000/proctoring/ws/${sessionId}`;
    
    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      console.log("Signaling socket connected");
      setWsConnected(true);
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setLastSignal(data);
    };

    socket.onclose = () => {
      console.log("Signaling socket disconnected");
      setWsConnected(false);
    };

    return () => {
      socket.close();
    };
  }, [sessionId]);

  const sendSignal = useCallback((data) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(data));
    }
  }, []);

  const requestFullscreen = useCallback(async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (document.documentElement.webkitRequestFullscreen) {
        await document.documentElement.webkitRequestFullscreen();
      } else if (document.documentElement.msRequestFullscreen) {
        await document.documentElement.msRequestFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen request failed", err);
    }
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        addViolation('Tab Switch', 'Tab switched or browser minimized');
      }
    };

    const handleBlur = () => {
      addViolation('Window Blur', 'Focus moved away from test window');
    };

    const handleFullscreenChange = () => {
      const isFull = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
      setIsFullscreen(isFull);
      if (!isFull) {
        addViolation('Fullscreen Exit', 'Candidate exited fullscreen mode');
      }
    };

    const handleKeyDown = (e) => {
      const forbiddenKeys = ['c', 'v', 'x', 'a'];
      if ((e.ctrlKey || e.metaKey) && forbiddenKeys.includes(e.key.toLowerCase())) {
        e.preventDefault();
        addViolation('Key Restriction', `Attempted to use Ctrl+${e.key.toUpperCase()}`);
      }
      
      if (e.altKey && e.key === 'Tab') {
        addViolation('Key Restriction', 'Attempted to use Alt+Tab');
      }

      if (e.key === 'F12') {
        e.preventDefault();
        addViolation('Key Restriction', 'Attempted to open Developer Tools (F12)');
      }
    };

    const handleCopyPaste = (e) => {
      e.preventDefault();
      addViolation('Action Blocked', `Unauthorized ${e.type} attempt`);
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      addViolation('Action Blocked', 'Right click is disabled');
    };

    const handleResize = () => {
      if (window.innerWidth < 800 || window.innerHeight < 600) {
        addViolation('Screen Size', 'Browser window is too small');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('cut', handleCopyPaste);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('resize', handleResize);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('cut', handleCopyPaste);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('resize', handleResize);
    };
  }, [addViolation]);

  return { 
    violations, 
    isFullscreen, 
    requestFullscreen, 
    wsConnected, 
    lastSignal, 
    sendSignal,
    addViolation 
  };
};

export default useProctoring;


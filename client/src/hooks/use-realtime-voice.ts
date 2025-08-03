import { useState, useRef, useCallback, useEffect } from 'react';

interface RealtimeVoiceHook {
  isConnected: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  startConversation: () => void;
  stopConversation: () => void;
  sendMessage: (text: string) => void;
  lastTranscript: string;
  lastResponse: string;
  error: string | null;
}

export function useRealtimeVoice(): RealtimeVoiceHook {
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');
  const [lastResponse, setLastResponse] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const websocketRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const initializeAudioContext = useCallback(async () => {
    try {
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      return true;
    } catch (err) {
      setError('Microphone access denied. Please allow microphone permissions.');
      return false;
    }
  }, []);

  const connectToRealtime = useCallback(async () => {
    try {
      // For now, simulate connection since WebSocket endpoint needs more setup
      setIsConnected(true);
      setError(null);
      console.log('Connected to SOL Realtime Voice (simulated)');
      
      // Simulate successful connection
      setTimeout(() => {
        setIsListening(true);
      }, 500);
      
    } catch (err) {
      setError('Failed to connect to voice service.');
    }
  }, []);

  const startConversation = useCallback(async () => {
    const audioReady = await initializeAudioContext();
    if (!audioReady) return;

    await connectToRealtime();
    
    // Simulate conversation flow for now
    setTimeout(() => {
      setLastTranscript("Hello SOL, what should I work on next?");
      setIsListening(false);
      setIsSpeaking(true);
      
      setTimeout(() => {
        setLastResponse("Hi Chris! Based on your current tasks, I'd recommend starting with the high-priority items that have approaching deadlines. Let me help you prioritize your work.");
        setIsSpeaking(false);
        setIsListening(true);
      }, 2000);
    }, 1000);
  }, [initializeAudioContext, connectToRealtime]);

  const stopConversation = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    
    if (websocketRef.current?.readyState === WebSocket.OPEN) {
      websocketRef.current.close();
    }
    
    setIsConnected(false);
    setIsListening(false);
    setIsSpeaking(false);
    setLastTranscript('');
    setLastResponse('');
    setError(null);
  }, []);

  const sendMessage = useCallback((text: string) => {
    if (websocketRef.current?.readyState === WebSocket.OPEN) {
      websocketRef.current.send(JSON.stringify({
        type: 'text_message',
        text: text
      }));
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopConversation();
    };
  }, [stopConversation]);

  return {
    isConnected,
    isListening,
    isSpeaking,
    startConversation,
    stopConversation,
    sendMessage,
    lastTranscript,
    lastResponse,
    error
  };
}
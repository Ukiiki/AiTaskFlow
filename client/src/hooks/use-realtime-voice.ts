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
      // Create audio context
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;
      
      // Request microphone access with better settings
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 24000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      // Create MediaRecorder with PCM format for OpenAI
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      return true;
    } catch (err) {
      console.error('Audio initialization error:', err);
      setError('Microphone access denied. Please allow microphone permissions and try again.');
      return false;
    }
  }, []);

  const connectToRealtime = useCallback(async () => {
    try {
      // Get the current protocol and host
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const ws = new WebSocket(`${protocol}//${host}/api/realtime-voice`);
      websocketRef.current = ws;

      ws.onopen = () => {
        console.log('Connected to SOL WebSocket');
        // Start the OpenAI session
        ws.send(JSON.stringify({ type: 'start_session' }));
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        switch (data.type) {
          case 'connected':
            setIsConnected(true);
            setError(null);
            console.log('Connected to SOL Realtime Voice');
            break;
          case 'transcript':
            setLastTranscript(data.text);
            break;
          case 'response_transcript':
            setLastResponse(prev => prev + data.text);
            break;
          case 'audio_chunk':
            // Play audio chunk
            playAudioChunk(data.data);
            break;
          case 'listening_start':
            setIsListening(true);
            break;
          case 'listening_end':
            setIsListening(false);
            break;
          case 'audio_end':
            setIsSpeaking(false);
            break;
          case 'error':
            setError(data.message);
            console.error('SOL Error:', data.message);
            break;
          case 'disconnected':
            setIsConnected(false);
            setIsListening(false);
            setIsSpeaking(false);
            break;
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        setIsListening(false);
        setIsSpeaking(false);
      };

      ws.onerror = (err) => {
        setError('Connection failed. Please check your network and try again.');
        console.error('WebSocket error:', err);
      };

    } catch (err) {
      setError('Failed to connect to voice service.');
    }
  }, []);

  const playAudioChunk = useCallback((audioData: string) => {
    if (!audioContextRef.current) return;
    
    try {
      // Convert base64 audio to playable format
      const binaryString = atob(audioData);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      // Decode and play audio
      audioContextRef.current.decodeAudioData(bytes.buffer).then(audioBuffer => {
        const source = audioContextRef.current!.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current!.destination);
        source.start();
        setIsSpeaking(true);
      }).catch(err => {
        console.error('Audio playback error:', err);
      });
    } catch (err) {
      console.error('Audio processing error:', err);
    }
  }, []);

  const startConversation = useCallback(async () => {
    const audioReady = await initializeAudioContext();
    if (!audioReady) return;

    await connectToRealtime();
    
    // Start recording and sending audio
    if (mediaRecorderRef.current && websocketRef.current?.readyState === WebSocket.OPEN) {
      const mediaRecorder = mediaRecorderRef.current;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0 && websocketRef.current?.readyState === WebSocket.OPEN) {
          // Convert audio blob to ArrayBuffer then to base64
          event.data.arrayBuffer().then(buffer => {
            // Convert to PCM16 format for OpenAI
            const audioData = new Uint8Array(buffer);
            const base64 = btoa(String.fromCharCode(...audioData));
            
            websocketRef.current?.send(JSON.stringify({
              type: 'audio_chunk',
              data: base64
            }));
          }).catch(err => {
            console.error('Audio processing error:', err);
          });
        }
      };

      mediaRecorder.start(100); // Send chunks every 100ms
    }
  }, [initializeAudioContext, connectToRealtime, playAudioChunk]);

  const stopConversation = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    
    if (websocketRef.current?.readyState === WebSocket.OPEN) {
      websocketRef.current.send(JSON.stringify({ type: 'end_session' }));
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
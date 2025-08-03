import { useState, useEffect, useRef, useCallback } from 'react';

// Add types for Speech Recognition API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface VoiceRecognitionHook {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  startListening: () => void;
  stopListening: () => void;
  error: string | null;
}

export function useVoiceRecognition(): VoiceRecognitionHook {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isStoppingRef = useRef(false);

  useEffect(() => {
    // Check if browser supports speech recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsSupported(true);
      
      const recognition = new SpeechRecognition();
      recognition.continuous = true; // Keep listening for wake words
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        const fullTranscript = finalTranscript || interimTranscript;
        setTranscript(fullTranscript);

        // Check for wake words
        if (fullTranscript.toLowerCase().includes('hey flow') || 
            fullTranscript.toLowerCase().includes('flow flow')) {
          // Wake word detected, continue listening for the actual command
          setTranscript('Wake word detected. Listening for command...');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        // Auto-restart for continuous wake word detection (but add stability checks)
        if (recognitionRef.current && !isStoppingRef.current) {
          setTimeout(() => {
            if (recognitionRef.current && !isStoppingRef.current) {
              try {
                recognitionRef.current.start();
              } catch (error) {
                console.log('Recognition restart failed:', error);
                // Back off if restart fails repeatedly
                setTimeout(() => {
                  if (recognitionRef.current && !isStoppingRef.current) {
                    try {
                      recognitionRef.current.start();
                    } catch (retryError) {
                      console.log('Recognition retry failed, disabling auto-restart');
                    }
                  }
                }, 2000);
              }
            }
          }, 500);
        }
      };

      recognition.onerror = (event: any) => {
        setError(`Voice recognition error: ${event.error}`);
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setIsSupported(false);
      setError('Speech recognition not supported in this browser');
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      isStoppingRef.current = false;
      setTranscript('');
      setError(null);
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.log('Failed to start recognition:', error);
        setError('Failed to start voice recognition');
      }
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    isStoppingRef.current = true;
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setTimeout(() => {
      isStoppingRef.current = false;
    }, 1000);
  }, []);

  return {
    isListening,
    isSupported,
    transcript,
    startListening,
    stopListening,
    error
  };
}

// Voice command parser
export function parseVoiceCommand(transcript: string): {
  type: 'project' | 'task' | 'chat' | 'unknown';
  action: string;
  content: string;
  priority?: 'low' | 'medium' | 'high';
  deadline?: string;
} {
  const lowerTranscript = transcript.toLowerCase().trim();
  
  // Project commands
  if (lowerTranscript.includes('add project') || lowerTranscript.includes('create project') || lowerTranscript.includes('new project')) {
    const content = extractContent(lowerTranscript, ['add project', 'create project', 'new project']);
    const priority = extractPriority(lowerTranscript);
    const deadline = extractDeadline(lowerTranscript);
    
    return {
      type: 'project',
      action: 'create',
      content,
      priority,
      deadline
    };
  }
  
  // Task commands
  if (lowerTranscript.includes('add task') || lowerTranscript.includes('create task') || lowerTranscript.includes('new task')) {
    const content = extractContent(lowerTranscript, ['add task', 'create task', 'new task']);
    const priority = extractPriority(lowerTranscript);
    const deadline = extractDeadline(lowerTranscript);
    
    return {
      type: 'task',
      action: 'create',
      content,
      priority,
      deadline
    };
  }
  
  // Chat/question commands
  if (lowerTranscript.includes('what should i') || lowerTranscript.includes('help me') || lowerTranscript.includes('recommend')) {
    return {
      type: 'chat',
      action: 'ask',
      content: transcript
    };
  }
  
  return {
    type: 'unknown',
    action: 'none',
    content: transcript
  };
}

function extractContent(transcript: string, triggers: string[]): string {
  for (const trigger of triggers) {
    const index = transcript.indexOf(trigger);
    if (index !== -1) {
      let content = transcript.substring(index + trigger.length).trim();
      
      // Remove priority and deadline info from content
      content = content.replace(/\b(high|medium|low)\s+(priority|importance)\b/gi, '').trim();
      content = content.replace(/\b(due|deadline|by)\s+\w+\b/gi, '').trim();
      content = content.replace(/\btomorrow\b/gi, '').trim();
      content = content.replace(/\bnext week\b/gi, '').trim();
      
      return content;
    }
  }
  return transcript;
}

function extractPriority(transcript: string): 'low' | 'medium' | 'high' | undefined {
  if (transcript.includes('high priority') || transcript.includes('urgent') || transcript.includes('important')) {
    return 'high';
  }
  if (transcript.includes('low priority') || transcript.includes('not urgent')) {
    return 'low';
  }
  if (transcript.includes('medium priority')) {
    return 'medium';
  }
  return undefined;
}

function extractDeadline(transcript: string): string | undefined {
  const today = new Date();
  
  if (transcript.includes('tomorrow')) {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  }
  
  if (transcript.includes('next week')) {
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek.toISOString().split('T')[0];
  }
  
  if (transcript.includes('this week')) {
    const thisWeek = new Date(today);
    thisWeek.setDate(thisWeek.getDate() + 3);
    return thisWeek.toISOString().split('T')[0];
  }
  
  return undefined;
}
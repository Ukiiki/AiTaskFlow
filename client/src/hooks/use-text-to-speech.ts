import { useRef, useCallback } from 'react';

interface TextToSpeechHook {
  speak: (text: string, options?: SpeechSynthesisUtteranceOptions) => void;
  stop: () => void;
  isSupported: boolean;
  isSpeaking: boolean;
}

interface SpeechSynthesisUtteranceOptions {
  voice?: SpeechSynthesisVoice;
  volume?: number;
  rate?: number;
  pitch?: number;
  lang?: string;
}

export function useTextToSpeech(): TextToSpeechHook {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const isSpeaking = isSupported ? speechSynthesis.speaking : false;

  const speak = useCallback((text: string, options: SpeechSynthesisUtteranceOptions = {}) => {
    if (!isSupported) return;

    // Stop any current speech
    speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Set default options optimized for SOL
    utterance.volume = options.volume ?? 0.8;
    utterance.rate = options.rate ?? 0.9; // Slightly slower for clarity
    utterance.pitch = options.pitch ?? 1.0;
    utterance.lang = options.lang ?? 'en-US';

    // Try to use a female voice for SOL if available
    if (options.voice) {
      utterance.voice = options.voice;
    } else {
      const voices = speechSynthesis.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.lang.includes('en') && 
        (voice.name.toLowerCase().includes('female') || 
         voice.name.toLowerCase().includes('samantha') ||
         voice.name.toLowerCase().includes('zira') ||
         voice.name.toLowerCase().includes('susan'))
      );
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }
    }

    utteranceRef.current = utterance;
    speechSynthesis.speak(utterance);
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    speechSynthesis.cancel();
  }, [isSupported]);

  return {
    speak,
    stop,
    isSupported,
    isSpeaking
  };
}

// Get available voices for SOL
export function getSOLVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }

  const voices = speechSynthesis.getVoices();
  
  // Prefer English female voices
  return voices.filter(voice => 
    voice.lang.includes('en') && 
    !voice.name.toLowerCase().includes('male')
  ).sort((a, b) => {
    // Prioritize certain voice names that work well for SOL
    const preferredNames = ['samantha', 'zira', 'susan', 'female'];
    const aScore = preferredNames.some(name => a.name.toLowerCase().includes(name)) ? 1 : 0;
    const bScore = preferredNames.some(name => b.name.toLowerCase().includes(name)) ? 1 : 0;
    return bScore - aScore;
  });
}
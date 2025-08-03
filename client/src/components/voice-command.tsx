import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { useVoiceRecognition, parseVoiceCommand } from '@/hooks/use-voice';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface VoiceCommandProps {
  onChat?: (message: string) => void;
  className?: string;
}

export function VoiceCommand({ onChat, className = "" }: VoiceCommandProps) {
  const [lastCommand, setLastCommand] = useState<string>('');
  const [wakeWordMode, setWakeWordMode] = useState(false);
  const [wakeWordActive, setWakeWordActive] = useState(false);
  const { isListening, isSupported, transcript, startListening, stopListening, error } = useVoiceRecognition();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createProjectMutation = useMutation({
    mutationFn: async (projectData: any) => {
      const response = await apiRequest("POST", "/api/projects", projectData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project created",
        description: "Voice command executed successfully",
      });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (taskData: any) => {
      const response = await apiRequest("POST", "/api/tasks", taskData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Task created", 
        description: "Voice command executed successfully",
      });
    },
  });

  useEffect(() => {
    if (!transcript || !transcript.trim() || !wakeWordActive) return;
    
    const lowerTranscript = transcript.toLowerCase();
    
    // Check for wake words first
    if (lowerTranscript.includes('hey flow') || lowerTranscript.includes('flow flow')) {
      if (!wakeWordMode) {
        setWakeWordMode(true);
        toast({
          title: "Wake word detected",
          description: "Say your command now...",
        });
        
        // Clear the transcript after detecting wake word
        setTimeout(() => {
          setWakeWordMode(false);
          toast({
            title: "Listening timeout",
            description: "Say 'Hey Flow' again to activate",
            variant: "destructive"
          });
        }, 8000); // 8 second timeout for command
      }
      return;
    }

    // Process commands when in wake word mode
    if (wakeWordMode) {
      // Remove any remaining wake words and process the command
      const cleanedTranscript = transcript
        .replace(/hey flow/gi, '')
        .replace(/flow flow/gi, '')
        .trim();
        
      if (cleanedTranscript && cleanedTranscript.length > 2) {
        const command = parseVoiceCommand(cleanedTranscript);
        setLastCommand(cleanedTranscript);
        setWakeWordMode(false);

        switch (command.type) {
          case 'project':
            if (command.content) {
              createProjectMutation.mutate({
                title: command.content,
                priority: command.priority || 'medium',
                deadline: command.deadline ? new Date(command.deadline).toISOString() : null,
                description: null
              });
            }
            break;

          case 'task':
            if (command.content) {
              createTaskMutation.mutate({
                title: command.content,
                priority: command.priority || 'medium',
                deadline: command.deadline ? new Date(command.deadline).toISOString() : null,
                description: null,
                category: 'work',
                estimatedMinutes: 45
              });
            }
            break;

          case 'chat':
            if (onChat) {
              onChat(command.content);
            }
            break;

          case 'unknown':
            toast({
              title: "Command not recognized",
              description: `Try saying "Add project: [name]" or "Create task: [name]"`,
              variant: "destructive"
            });
            break;
        }
      }
    }
  }, [transcript, wakeWordActive, wakeWordMode]);

  if (!isSupported) {
    return (
      <div className="p-4 bg-red-400/10 rounded-lg border border-red-400/30">
        <div className="text-red-400 text-sm font-medium mb-2">Speech Recognition Not Supported</div>
        <div className="text-red-300 text-xs">
          Your browser doesn't support speech recognition. Try using Chrome, Edge, or Safari.
          <br />Use Wispr Flow for voice input instead.
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center gap-3">
        <Button
          onClick={() => {
            if (wakeWordActive) {
              setWakeWordActive(false);
              setWakeWordMode(false);
              stopListening();
            } else {
              setWakeWordActive(true);
              startListening();
            }
          }}
          variant={wakeWordActive ? "destructive" : "outline"}
          size="sm"
          className={`glass-effect border-blue-grotto/30 ${
            wakeWordActive 
              ? 'bg-red-500/20 border-red-400 text-red-400 animate-pulse' 
              : 'text-blue-grotto hover:bg-blue-grotto/20'
          }`}
        >
          {wakeWordActive ? (
            <>
              <MicOff className="w-4 h-4 mr-2" />
              Stop Wake Word
            </>
          ) : (
            <>
              <Mic className="w-4 h-4 mr-2" />
              Enable Wake Word
            </>
          )}
        </Button>

        {wakeWordActive && !wakeWordMode && (
          <Badge className="bg-blue-grotto/20 text-blue-grotto border-blue-grotto animate-pulse">
            <Volume2 className="w-3 h-3 mr-1" />
            Say "Hey Flow" or "Flow Flow"
          </Badge>
        )}
        
        {wakeWordMode && (
          <Badge className="bg-green-400/20 text-green-400 border-green-400 animate-pulse">
            <Volume2 className="w-3 h-3 mr-1" />
            Listening for Command...
          </Badge>
        )}
      </div>

      {transcript && (
        <div className="glass-effect p-3 rounded-lg border border-blue-grotto/30">
          <div className="text-xs text-blue-green mb-1">Voice Input:</div>
          <div className="text-baby-blue text-sm">{transcript}</div>
        </div>
      )}

      {lastCommand && lastCommand !== transcript && (
        <div className="glass-effect p-3 rounded-lg border border-green-400/30 bg-green-400/10">
          <div className="text-xs text-green-400 mb-1">Last Command:</div>
          <div className="text-green-300 text-sm">{lastCommand}</div>
        </div>
      )}

      {error && (
        <div className="glass-effect p-3 rounded-lg border border-red-400/30 bg-red-400/10">
          <div className="text-xs text-red-400 mb-1">Error:</div>
          <div className="text-red-300 text-sm">{error}</div>
        </div>
      )}

      {/* Status Display */}
      <div className="p-3 bg-navy-dark/20 rounded-lg border border-blue-grotto/20">
        <div className="text-xs text-blue-green mb-2">Status:</div>
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isSupported ? 'bg-green-400' : 'bg-red-400'}`}></div>
            <span className="text-xs text-baby-blue">
              Speech Recognition: {isSupported ? 'Supported' : 'Not Supported'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${wakeWordActive ? 'bg-blue-grotto animate-pulse' : 'bg-gray-400'}`}></div>
            <span className="text-xs text-baby-blue">
              Wake Word Detection: {wakeWordActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isListening ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>
            <span className="text-xs text-baby-blue">
              Microphone: {isListening ? 'Listening' : 'Idle'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
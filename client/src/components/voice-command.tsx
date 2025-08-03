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
  const [isSimpleMode, setIsSimpleMode] = useState(true);
  const [lastCommand, setLastCommand] = useState<string>('');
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
    if (!transcript || !transcript.trim()) return;
    
    // Wait for a longer, more complete transcript
    if (isSimpleMode && transcript.length > 5) {
      // Debounce processing to wait for complete speech
      const timeoutId = setTimeout(() => {
        const command = parseVoiceCommand(transcript);
        setLastCommand(transcript);

        switch (command.type) {
          case 'project':
            if (command.content) {
              createProjectMutation.mutate({
                title: command.content,
                priority: command.priority || 'medium',
                deadline: command.deadline ? new Date(command.deadline).toISOString() : null,
                description: null
              });
              toast({
                title: "Project created",
                description: `"${command.content}"`,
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
              toast({
                title: "Task created",
                description: `"${command.content}"`,
              });
            }
            break;

          case 'chat':
            if (onChat) {
              onChat(command.content);
            }
            toast({
              title: "Chat message",
              description: `"${command.content}"`,
            });
            break;

          case 'unknown':
            toast({
              title: "Voice input received",
              description: `Heard: "${transcript}"`,
            });
            break;
        }
        
        // Stop listening after processing
        stopListening();
      }, 2000); // Wait 2 seconds for complete speech

      return () => clearTimeout(timeoutId);
    }
  }, [transcript, isSimpleMode, createProjectMutation, createTaskMutation, onChat, toast, stopListening]);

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
            if (isListening) {
              stopListening();
            } else {
              startListening();
            }
          }}
          variant={isListening ? "destructive" : "default"}
          size="sm"
          className={`glass-effect ${
            isListening 
              ? 'bg-red-500/20 border-red-400 text-red-400 animate-pulse' 
              : 'bg-blue-grotto text-navy hover:bg-blue-green'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4 mr-2" />
              Stop Listening
            </>
          ) : (
            <>
              <Mic className="w-4 h-4 mr-2" />
              Start Voice Input
            </>
          )}
        </Button>

        {isListening && (
          <Badge className="bg-green-400/20 text-green-400 border-green-400 animate-pulse">
            <Volume2 className="w-3 h-3 mr-1" />
            Listening... Speak clearly
          </Badge>
        )}
        
        {transcript && isListening && (
          <Badge className="bg-blue-400/20 text-blue-400 border-blue-400">
            Hearing: "{transcript.substring(0, 30)}..."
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

      {/* Simple Instructions */}
      <div className="p-3 bg-navy-dark/20 rounded-lg border border-blue-grotto/20">
        <div className="text-xs text-blue-green mb-2">How to Use:</div>
        <div className="space-y-1 text-xs text-baby-blue">
          <div>1. Click "Start Voice Input"</div>
          <div>2. Say your command (e.g., "Add task: Call dentist high priority")</div>
          <div>3. It will automatically process and stop</div>
        </div>
        <div className="mt-2 space-y-1">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isSupported ? 'bg-green-400' : 'bg-red-400'}`}></div>
            <span className="text-xs text-baby-blue">
              Speech Recognition: {isSupported ? 'Working' : 'Not Supported'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isListening ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>
            <span className="text-xs text-baby-blue">
              Status: {isListening ? 'Listening Now' : 'Ready'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
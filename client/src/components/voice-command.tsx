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
    if (transcript && !isListening) {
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
  }, [transcript, isListening]);

  if (!isSupported) {
    return null;
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center gap-3">
        <Button
          onClick={isListening ? stopListening : startListening}
          variant={isListening ? "destructive" : "outline"}
          size="sm"
          className={`glass-effect border-blue-grotto/30 ${
            isListening 
              ? 'bg-red-500/20 border-red-400 text-red-400 animate-pulse' 
              : 'text-blue-grotto hover:bg-blue-grotto/20'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4 mr-2" />
              Listening...
            </>
          ) : (
            <>
              <Mic className="w-4 h-4 mr-2" />
              Voice Command
            </>
          )}
        </Button>

        {isListening && (
          <Badge className="bg-blue-grotto/20 text-blue-grotto border-blue-grotto animate-pulse">
            <Volume2 className="w-3 h-3 mr-1" />
            Listening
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

      <div className="text-xs text-blue-green">
        <div className="mb-1">Try saying:</div>
        <ul className="space-y-1 pl-2">
          <li>• "Add project: Website redesign"</li>
          <li>• "Create task: Call dentist high priority"</li>
          <li>• "New project: Kitchen remodel due next week"</li>
          <li>• "What should I work on next?"</li>
        </ul>
      </div>
    </div>
  );
}
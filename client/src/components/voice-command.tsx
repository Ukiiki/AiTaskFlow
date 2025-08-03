import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Volume2, VolumeX } from 'lucide-react';
import { parseVoiceCommand } from '@/hooks/use-voice';
import { useTextToSpeech } from '@/hooks/use-text-to-speech';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface VoiceCommandProps {
  onChat?: (message: string) => void;
  className?: string;
}

export function VoiceCommand({ onChat, className = "" }: VoiceCommandProps) {
  const [commandText, setCommandText] = useState('');
  const [lastCommand, setLastCommand] = useState<string>('');
  const [lastResponse, setLastResponse] = useState<string>('');
  const { toast } = useToast();
  const { speak, stop, isSpeaking, isSupported: ttsSupported } = useTextToSpeech();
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

  const solRespond = (message: string) => {
    setLastResponse(message);
    if (ttsSupported) {
      speak(message);
    }
  };

  const handleSubmitCommand = () => {
    if (!commandText.trim()) return;
    
    const command = parseVoiceCommand(commandText);
    setLastCommand(commandText);

    switch (command.type) {
      case 'project':
        if (command.content) {
          createProjectMutation.mutate({
            title: command.content,
            priority: command.priority || 'medium',
            deadline: command.deadline ? new Date(command.deadline).toISOString() : null,
            description: null
          });
          solRespond(`I've created the project "${command.content}" for you. It's been added to your project board.`);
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
          solRespond(`Task "${command.content}" has been added to your smart queue. I've prioritized it based on your current workload.`);
        }
        break;

      case 'chat':
        if (onChat) {
          onChat(command.content);
        } else {
          // Use OpenAI to generate a proper response
          fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: command.content })
          })
          .then(res => res.json())
          .then(data => {
            solRespond(data.response);
          })
          .catch(() => {
            solRespond("I'm thinking about that. Let me help you prioritize your next steps.");
          });
        }
        break;

      case 'unknown':
        // Try to be helpful with unrecognized commands
        if (commandText.toLowerCase().includes('help') || commandText.toLowerCase().includes('what')) {
          solRespond("I can help you add tasks and projects. Try saying 'Add task: call dentist' or 'Create project: website redesign'. What would you like to work on?");
        } else {
          solRespond(`I heard "${commandText}" but I'm not sure what you'd like me to do. Try starting with 'Add task' or 'Create project'.`);
        }
        break;
    }
    
    setCommandText('');
  };

  // Always show the text input version

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <Input
            value={commandText}
            onChange={(e) => setCommandText(e.target.value)}
            placeholder="Speak to SOL: Add task: Call dentist"
            className="bg-navy border-blue-grotto/50 text-baby-blue"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSubmitCommand();
              }
            }}
          />
        </div>
        <Button
          onClick={handleSubmitCommand}
          disabled={!commandText.trim()}
          className="bg-blue-grotto text-navy hover:bg-blue-green"
        >
          <Send className="w-4 h-4" />
        </Button>
        {ttsSupported && (
          <Button
            onClick={() => isSpeaking ? stop() : speak("Hi Chris, I'm SOL, your AI assistant. I'm ready to help you prioritize and manage your tasks.")}
            variant="outline"
            className="border-blue-grotto/30 text-blue-green hover:bg-blue-grotto/20"
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </Button>
        )}
      </div>

      {lastResponse && (
        <div className="glass-effect p-4 rounded-lg border border-blue-grotto/30 bg-blue-grotto/10">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="text-xs text-blue-green mb-1">SOL says:</div>
              <div className="text-baby-blue text-sm">{lastResponse}</div>
            </div>
            {ttsSupported && (
              <Button
                onClick={() => isSpeaking ? stop() : speak(lastResponse)}
                variant="ghost"
                size="sm"
                className="ml-2 text-blue-green hover:text-blue-grotto"
              >
                {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="text-xs text-blue-green/70">
        Use Wispr Flow in the text field above to speak to SOL. SOL will respond with voice.
      </div>
    </div>
  );
}
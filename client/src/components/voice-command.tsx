import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Type } from 'lucide-react';
import { parseVoiceCommand } from '@/hooks/use-voice';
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
          title: "Command processed",
          description: `Input: "${commandText}"`,
        });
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
            placeholder="Add task: Call dentist"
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
      </div>

      <div className="text-xs text-blue-green/70">
        Examples: "Add task: Call dentist" or "Create project: Website redesign"
      </div>
    </div>
  );
}
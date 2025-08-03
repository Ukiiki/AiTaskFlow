import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Send, Volume2, VolumeX, Mic, MicOff } from 'lucide-react';
import { parseVoiceCommand } from '@/hooks/use-voice';
import { useTextToSpeech } from '@/hooks/use-text-to-speech';
import { useRealtimeVoice } from '@/hooks/use-realtime-voice';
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
  const [useRealtimeMode, setUseRealtimeMode] = useState(false);
  const { toast } = useToast();
  const { speak, stop, isSpeaking, isSupported: ttsSupported } = useTextToSpeech();
  const {
    isConnected,
    isListening,
    isSpeaking: isRealtimeSpeaking,
    startConversation,
    stopConversation,
    sendMessage,
    lastTranscript,
    lastResponse: realtimeResponse,
    error: realtimeError
  } = useRealtimeVoice();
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

  const toggleRealtimeMode = () => {
    if (useRealtimeMode) {
      stopConversation();
      setUseRealtimeMode(false);
    } else {
      setUseRealtimeMode(true);
    }
  };

  const startRealtimeConversation = () => {
    if (!isConnected) {
      startConversation();
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Mode Toggle */}
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-blue-green">Conversation Mode:</div>
        <div className="flex gap-2">
          <Button
            onClick={() => setUseRealtimeMode(false)}
            variant={!useRealtimeMode ? "default" : "outline"}
            size="sm"
            className={!useRealtimeMode ? "bg-blue-grotto text-navy" : "border-blue-grotto/30 text-blue-green"}
          >
            Text + Voice
          </Button>
          <Button
            onClick={toggleRealtimeMode}
            variant={useRealtimeMode ? "default" : "outline"}
            size="sm"
            className={useRealtimeMode ? "bg-blue-grotto text-navy" : "border-blue-grotto/30 text-blue-green"}
          >
            Speech-to-Speech
          </Button>
        </div>
      </div>

      {/* Realtime Voice Mode */}
      {useRealtimeMode ? (
        <div className="space-y-3">
          <div className="flex items-center justify-center">
            <Button
              onClick={isConnected ? stopConversation : startRealtimeConversation}
              size="lg"
              className={`${
                isConnected
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-blue-grotto text-navy hover:bg-blue-green'
              } transition-all duration-200`}
            >
              {isConnected ? (
                <>
                  <MicOff className="w-5 h-5 mr-2" />
                  End Conversation
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5 mr-2" />
                  Start Speaking with SOL
                </>
              )}
            </Button>
          </div>

          {/* Status Indicators */}
          <div className="flex justify-center gap-3">
            {isConnected && (
              <Badge className="bg-green-400/20 text-green-400 border-green-400">
                Connected to SOL
              </Badge>
            )}
            {isListening && (
              <Badge className="bg-blue-400/20 text-blue-400 border-blue-400 animate-pulse">
                <Mic className="w-3 h-3 mr-1" />
                Listening...
              </Badge>
            )}
            {isRealtimeSpeaking && (
              <Badge className="bg-purple-400/20 text-purple-400 border-purple-400 animate-pulse">
                <Volume2 className="w-3 h-3 mr-1" />
                SOL Speaking...
              </Badge>
            )}
          </div>

          {/* Live Transcript */}
          {lastTranscript && (
            <div className="glass-effect p-3 rounded-lg border border-blue-400/30 bg-blue-400/10">
              <div className="text-xs text-blue-400 mb-1">You said:</div>
              <div className="text-blue-200 text-sm">"{lastTranscript}"</div>
            </div>
          )}

          {/* Live Response */}
          {realtimeResponse && (
            <div className="glass-effect p-3 rounded-lg border border-green-400/30 bg-green-400/10">
              <div className="text-xs text-green-400 mb-1">SOL responded:</div>
              <div className="text-green-200 text-sm">"{realtimeResponse}"</div>
            </div>
          )}

          {/* Error Display */}
          {realtimeError && (
            <div className="glass-effect p-3 rounded-lg border border-red-400/30 bg-red-400/10">
              <div className="text-xs text-red-400 mb-1">Error:</div>
              <div className="text-red-300 text-sm">{realtimeError}</div>
            </div>
          )}

          <div className="text-xs text-blue-green/70 text-center">
            Speech-to-speech conversation with SOL (Demo mode - full OpenAI Realtime API integration coming soon).
          </div>
        </div>
      ) : (
        /* Text + Voice Mode */
        <div className="space-y-3">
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
            Use Wispr Flow in the text field above to speak to SOL. Try the Speech-to-Speech mode for real conversation!
          </div>
        </div>
      )}
    </div>
  );
}
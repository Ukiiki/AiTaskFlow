import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Bot, User, Volume2, VolumeX } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useTextToSpeech } from "@/hooks/use-text-to-speech";
import type { Task, ChatMessage } from "@shared/schema";

interface AIChatInterfaceProps {
  tasks: Task[];
  onTaskSelected: (task: Task) => void;
  onStartTimer: () => void;
}

export function AIChatInterface({ tasks, onTaskSelected, onStartTimer }: AIChatInterfaceProps) {
  const [message, setMessage] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const queryClient = useQueryClient();
  const { speak, stop, isSupported: ttsSupported, isSpeaking } = useTextToSpeech();

  const { data: chatHistory = [] } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat/messages"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/chat/send", { content });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      setMessage("");
      
      // Auto-speak SOL's response if enabled
      if (autoSpeak && ttsSupported && data.assistantMessage?.content) {
        speak(data.assistantMessage.content);
      }
    },
  });

  const handleSend = () => {
    if (message.trim()) {
      sendMessageMutation.mutate(message);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTaskAction = (action: string, task?: Task) => {
    if (action === "start" && task) {
      onTaskSelected(task);
      onStartTimer();
    }
  };

  return (
    <div className="glass-effect rounded-xl shadow-lg overflow-hidden">
      <div className="p-6 border-b border-blue-grotto/20">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-grotto/20 rounded-full flex items-center justify-center">
            <Bot className="w-5 h-5 text-blue-grotto" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-baby-blue">SOL Assistant</h2>
            <p className="text-blue-green text-sm">Your AI focus companion</p>
          </div>
          
          {ttsSupported && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAutoSpeak(!autoSpeak)}
              className={`${autoSpeak ? 'text-blue-grotto' : 'text-gray-400'} hover:bg-blue-grotto/20`}
            >
              {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </Button>
          )}
        </div>
      </div>
      
      <ScrollArea className="h-96 p-6">
        <div className="space-y-4">
          {chatHistory.length === 0 && (
            <div className="text-center py-8">
              <Bot className="w-12 h-12 text-blue-grotto mx-auto mb-4" />
              <p className="text-blue-green text-sm">
                Hi! I'm SOL, your AI focus assistant. Ask me about your task priorities and I'll help you decide what to work on next. I can speak my responses too!
              </p>
            </div>
          )}
          
          {chatHistory.map((msg) => (
            <div key={msg.id} className="flex items-start space-x-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === 'user' ? 'bg-blue-green/30' : 'bg-blue-grotto/30'
              }`}>
                {msg.role === 'user' ? (
                  <User className="w-4 h-4 text-blue-green" />
                ) : (
                  <Bot className="w-4 h-4 text-blue-grotto" />
                )}
              </div>
              <div className={`rounded-lg p-3 max-w-lg ${
                msg.role === 'user' 
                  ? 'bg-blue-green/10 border border-blue-green/20' 
                  : 'bg-navy-dark/50 border border-blue-grotto/20'
              }`}>
                <div className="flex items-start justify-between">
                  <p className="text-baby-blue text-sm whitespace-pre-wrap flex-1">{msg.content}</p>
                  
                  {msg.role === 'assistant' && ttsSupported && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => isSpeaking ? stop() : speak(msg.content)}
                      className="ml-2 flex-shrink-0 text-blue-grotto hover:bg-blue-grotto/20"
                    >
                      {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </Button>
                  )}
                </div>
                
                {msg.role === 'assistant' && msg.content.includes('quarterly report') && (
                  <div className="flex space-x-2 mt-3">
                    <Button 
                      size="sm"
                      className="bg-blue-grotto text-navy hover:bg-blue-green"
                      onClick={() => {
                        const task = tasks.find(t => t.title.toLowerCase().includes('quarterly'));
                        if (task) handleTaskAction("start", task);
                      }}
                    >
                      Started this
                    </Button>
                    <Button 
                      size="sm"
                      variant="outline"
                      className="border-navy-dark text-blue-green hover:bg-navy-light"
                    >
                      Skip because...
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {sendMessageMutation.isPending && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-blue-grotto/30 rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-blue-grotto" />
              </div>
              <div className="bg-navy-dark/50 border border-blue-grotto/20 rounded-lg p-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-blue-green rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-green rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-blue-green rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
      
      <div className="p-4 border-t border-blue-grotto/30">
        <div className="flex space-x-3">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me about task priorities..."
            className="flex-1 bg-navy border-blue-grotto/50 text-baby-blue placeholder:text-blue-green/60 focus:border-blue-green"
            disabled={sendMessageMutation.isPending}
          />
          <Button 
            onClick={handleSend}
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-blue-grotto text-navy hover:bg-blue-green"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

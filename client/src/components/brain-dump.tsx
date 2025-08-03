import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Brain, Plus, Trash2, ArrowRight, CheckCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface BrainDumpItem {
  id: number;
  content: string;
  createdAt: string;
  processed: boolean;
}

export function BrainDump() {
  const [newItem, setNewItem] = useState("");
  const queryClient = useQueryClient();

  const { data: items = [] } = useQuery<BrainDumpItem[]>({
    queryKey: ["/api/brain-dump"],
    initialData: [
      {
        id: 1,
        content: "Call dentist about appointment reschedule - they said Tuesday or Wednesday works better",
        createdAt: new Date().toISOString(),
        processed: false
      },
      {
        id: 2,
        content: "Research new CRM software options, maybe HubSpot or Salesforce, need something that integrates with our current email system",
        createdAt: new Date().toISOString(),
        processed: false
      },
      {
        id: 3,
        content: "Kitchen renovation - get quotes from contractors, check permits needed, look into appliance packages",
        createdAt: new Date().toISOString(),
        processed: false
      },
      {
        id: 4,
        content: "Review quarterly budget numbers before Friday meeting",
        createdAt: new Date().toISOString(),
        processed: true
      }
    ]
  });

  const addItemMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/brain-dump", { content });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brain-dump"] });
      setNewItem("");
    },
  });

  const markProcessedMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("PATCH", `/api/brain-dump/${id}`, { processed: true });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brain-dump"] });
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/brain-dump/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brain-dump"] });
    },
  });

  const handleAdd = () => {
    if (newItem.trim()) {
      addItemMutation.mutate(newItem);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleAdd();
    }
  };

  const unprocessedItems = items.filter(item => !item.processed);
  const processedItems = items.filter(item => item.processed);

  return (
    <div className="space-y-6">
      
      {/* Quick Add */}
      <Card className="glass-effect border-blue-grotto/30">
        <CardHeader>
          <CardTitle className="text-baby-blue flex items-center space-x-2">
            <Brain className="w-5 h-5" />
            <span>Brain Dump</span>
          </CardTitle>
          <p className="text-blue-green text-sm">
            Capture everything on your mind. We'll organize it later.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Type anything that's on your mind... tasks, ideas, reminders, whatever. Just get it out of your head and onto here. Press Cmd+Enter to add quickly."
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={handleKeyPress}
            className="bg-navy border-blue-grotto/50 text-baby-blue min-h-[100px] resize-none"
            rows={4}
          />
          <div className="flex justify-between items-center">
            <p className="text-xs text-blue-green/70">
              Tip: Use Wispr Flow for voice-to-text input
            </p>
            <Button
              onClick={handleAdd}
              disabled={!newItem.trim() || addItemMutation.isPending}
              className="bg-blue-grotto text-navy hover:bg-blue-green"
            >
              <Plus className="w-4 h-4 mr-2" />
              Dump It
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Unprocessed Items */}
      <Card className="glass-effect border-blue-grotto/30">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-baby-blue">
              To Organize ({unprocessedItems.length})
            </CardTitle>
            <Badge variant="outline" className="border-yellow-400/50 text-yellow-400">
              Needs Processing
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {unprocessedItems.length === 0 ? (
            <p className="text-blue-green/70 text-center py-8">
              Your brain is clear! Nothing waiting to be organized.
            </p>
          ) : (
            <div className="space-y-3">
              {unprocessedItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 bg-navy-dark/20 rounded-lg border border-blue-grotto/10 hover:border-blue-green/30 transition-all"
                >
                  <p className="text-baby-blue text-sm leading-relaxed mb-3">
                    {item.content}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-blue-green/70">
                      {new Date(item.createdAt).toLocaleDateString()} at {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markProcessedMutation.mutate(item.id)}
                        className="border-green-400/50 text-green-400 hover:bg-green-400/10"
                      >
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Organized
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => deleteItemMutation.mutate(item.id)}
                        className="border-red-400/50 text-red-400 hover:bg-red-400/10"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SOL Integration Hint */}
      <Card className="glass-effect border-blue-grotto/30 bg-blue-grotto/5">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <ArrowRight className="w-5 h-5 text-blue-grotto mt-0.5" />
            <div>
              <h4 className="text-baby-blue font-medium text-sm mb-1">
                Pro Tip: Let SOL Help Organize
              </h4>
              <p className="text-blue-green text-xs leading-relaxed">
                Copy any brain dump item and paste it into SOL's chat. Say "Help me turn this into proper tasks and projects" and SOL will break it down into actionable items with priorities and deadlines.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recently Processed */}
      {processedItems.length > 0 && (
        <Card className="glass-effect border-blue-grotto/30">
          <CardHeader>
            <CardTitle className="text-baby-blue">
              Recently Organized ({processedItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {processedItems.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-navy-dark/10 rounded-lg border border-green-400/20"
                >
                  <p className="text-blue-green/80 text-sm line-through">
                    {item.content}
                  </p>
                  <span className="text-xs text-green-400">
                    ✓ Organized
                  </span>
                </div>
              ))}
              {processedItems.length > 3 && (
                <p className="text-xs text-blue-green/70 text-center pt-2">
                  ... and {processedItems.length - 3} more
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
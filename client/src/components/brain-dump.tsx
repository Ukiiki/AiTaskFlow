import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, Plus, Trash2, ArrowRight, CheckCircle, FileText, Zap, Copy, Settings } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { BrainDumpToTaskDialog } from "./brain-dump-to-task-dialog";

interface BrainDumpItem {
  id: number;
  content: string;
  createdAt: string;
  processed: boolean;
}

export function BrainDump() {
  const [newItem, setNewItem] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedTasks, setExtractedTasks] = useState<string[]>([]);
  const [selectedItemForTask, setSelectedItemForTask] = useState<BrainDumpItem | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: items = [] } = useQuery<BrainDumpItem[]>({
    queryKey: ["/api/brain-dump"]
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

  const processWithSOL = async () => {
    if (!bulkText.trim()) return;
    
    setIsProcessing(true);
    try {
      const response = await apiRequest("POST", "/api/chat/extract-tasks", { 
        content: bulkText 
      });
      const data = await response.json();
      
      if (data.tasks && data.tasks.length > 0) {
        setExtractedTasks(data.tasks);
        toast({
          title: "Tasks Extracted!",
          description: `SOL found ${data.tasks.length} actionable items from your text.`,
        });
      } else {
        toast({
          title: "No Tasks Found",
          description: "SOL didn't find any clear actionable items in this text.",
        });
      }
    } catch (error) {
      toast({
        title: "Processing Failed",
        description: "Couldn't process the text. Try again or paste it into SOL's chat.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Text copied to clipboard",
    });
  };

  const unprocessedItems = items.filter(item => !item.processed);
  const processedItems = items.filter(item => item.processed);

  return (
    <div className="space-y-6">
      
      {/* Brain Dump Tabs */}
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
        <CardContent>
          <Tabs defaultValue="quick" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="quick" className="data-[state=active]:bg-blue-grotto/20">
                <Plus className="w-4 h-4 mr-2" />
                Quick Add
              </TabsTrigger>
              <TabsTrigger value="bulk" className="data-[state=active]:bg-blue-grotto/20">
                <FileText className="w-4 h-4 mr-2" />
                Bulk Text
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="quick" className="space-y-4">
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
            </TabsContent>

            <TabsContent value="bulk" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Input Side */}
                <div className="space-y-4">
                  <div>
                    <h4 className="text-baby-blue font-medium text-sm mb-2">
                      Paste Large Text Block
                    </h4>
                    <p className="text-blue-green/70 text-xs mb-3">
                      Call scripts, meeting notes, email threads, documents - anything with actionable items
                    </p>
                    <Textarea
                      placeholder={`Paste your call script, meeting notes, or any large text here...

Example:
"Call John about the project update by Friday. Need to review the budget spreadsheet before the meeting. Schedule follow-up with the design team. Book conference room for next week's presentation. Research competitors pricing for the proposal."`}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      className="bg-navy border-blue-grotto/50 text-baby-blue min-h-[200px] resize-none text-xs"
                      rows={10}
                    />
                  </div>
                  <Button
                    onClick={processWithSOL}
                    disabled={!bulkText.trim() || isProcessing}
                    className="w-full bg-blue-grotto text-navy hover:bg-blue-green"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    {isProcessing ? "SOL is analyzing..." : "Extract Tasks with SOL"}
                  </Button>
                </div>

                {/* Results Side */}
                <div className="space-y-4">
                  <h4 className="text-baby-blue font-medium text-sm">
                    Extracted Tasks ({extractedTasks.length})
                  </h4>
                  {extractedTasks.length === 0 ? (
                    <div className="p-6 bg-navy-dark/20 rounded-lg border border-blue-grotto/10 text-center">
                      <p className="text-blue-green/70 text-sm">
                        Paste text and click "Extract Tasks" to see SOL's analysis
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                      {extractedTasks.map((task, index) => (
                        <div
                          key={index}
                          className="p-3 bg-navy-dark/20 rounded-lg border border-blue-grotto/10 group hover:border-blue-green/30 transition-all"
                        >
                          <p className="text-baby-blue text-sm leading-relaxed mb-2">
                            {task}
                          </p>
                          <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(task)}
                              className="border-blue-grotto/50 text-blue-grotto hover:bg-blue-grotto/10"
                            >
                              <Copy className="w-3 h-3 mr-1" />
                              Copy
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setNewItem(task);
                                handleAdd();
                              }}
                              className="border-green-400/50 text-green-400 hover:bg-green-400/10"
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Add to Setup Queue
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {extractedTasks.length > 0 && (
                    <div className="space-y-3">
                      <div className="p-3 bg-blue-grotto/10 rounded-lg">
                        <p className="text-xs text-blue-green mb-2">
                          <strong>Next Steps:</strong>
                        </p>
                        <ul className="text-xs text-blue-green space-y-1">
                          <li>• Add to Setup Queue for detailed configuration with SOL</li>
                          <li>• Or create all as basic tasks and refine later</li>
                        </ul>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          onClick={() => {
                            extractedTasks.forEach(task => {
                              addItemMutation.mutate(task);
                            });
                            setExtractedTasks([]);
                            setBulkText("");
                          }}
                          className="flex-1 bg-blue-grotto text-navy hover:bg-blue-green"
                          disabled={addItemMutation.isPending}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add to Task Setup Queue
                        </Button>
                        <Button
                          onClick={async () => {
                            try {
                              for (const task of extractedTasks) {
                                await apiRequest("POST", "/api/tasks", {
                                  title: task,
                                  description: "",
                                  priority: "medium",
                                  category: "work",
                                  energyRequired: "medium",
                                  estimatedMinutes: 45
                                });
                              }
                              queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
                              setExtractedTasks([]);
                              setBulkText("");
                              toast({
                                title: "Tasks Created!",
                                description: `Created ${extractedTasks.length} tasks. You can refine them in your Smart Queue.`,
                              });
                            } catch (error) {
                              toast({
                                title: "Creation Failed",
                                description: "Couldn't create tasks. Try adding to Brain Dump instead.",
                                variant: "destructive",
                              });
                            }
                          }}
                          variant="outline"
                          className="flex-1 border-green-400/50 text-green-400 hover:bg-green-400/10"
                        >
                          <Zap className="w-4 h-4 mr-2" />
                          Create All as Basic Tasks
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>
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
                        onClick={() => setSelectedItemForTask(item)}
                        className="border-blue-grotto/50 text-blue-grotto hover:bg-blue-grotto/10"
                      >
                        <Settings className="w-3 h-3 mr-1" />
                        Create Task
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markProcessedMutation.mutate(item.id)}
                        className="border-green-400/50 text-green-400 hover:bg-green-400/10"
                      >
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Just Mark Done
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
                Working with Whole Lists
              </h4>
              <div className="text-blue-green text-xs leading-relaxed space-y-2">
                <p><strong>For individual items:</strong> Use "Create Task" to get SOL's detailed analysis with priorities and deadlines.</p>
                <p><strong>For whole lists:</strong> Use Bulk Text tab → Extract Tasks → then either:</p>
                <ul className="ml-4 space-y-1">
                  <li>• "Add to Setup Queue" for individual detailed configuration with SOL</li>
                  <li>• "Create All as Basic Tasks" for quick batch creation</li>
                </ul>
              </div>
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

      {/* Convert to Task Dialog */}
      {selectedItemForTask && (
        <BrainDumpToTaskDialog
          isOpen={!!selectedItemForTask}
          onClose={() => setSelectedItemForTask(null)}
          brainDumpContent={selectedItemForTask.content}
          brainDumpId={selectedItemForTask.id}
        />
      )}
    </div>
  );
}
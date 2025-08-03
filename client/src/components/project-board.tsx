import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Plus, Flag, Target } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Project } from "@shared/schema";
import { motion } from "framer-motion";

const PRIORITY_COLORS = {
  low: "bg-blue-green/20 text-blue-green border-blue-green",
  medium: "bg-blue-grotto/20 text-blue-grotto border-blue-grotto", 
  high: "bg-red-400/20 text-red-400 border-red-400"
};

const STATUS_COLORS = {
  not_started: "bg-gray-400/20 text-gray-400",
  in_progress: "bg-blue-grotto/20 text-blue-grotto",
  on_hold: "bg-yellow-400/20 text-yellow-400",
  completed: "bg-green-400/20 text-green-400"
};

interface ProjectBoardProps {
  onProjectSelected?: (project: Project) => void;
}

export function ProjectBoard({ onProjectSelected }: ProjectBoardProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newProject, setNewProject] = useState({
    title: "",
    description: "",
    priority: "medium" as const,
    deadline: "",
    color: "#189AB4"
  });

  const queryClient = useQueryClient();

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const createProjectMutation = useMutation({
    mutationFn: async (projectData: typeof newProject) => {
      const response = await apiRequest("POST", "/api/projects", {
        ...projectData,
        deadline: projectData.deadline ? new Date(projectData.deadline).toISOString() : null
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      setIsCreateOpen(false);
      setNewProject({
        title: "",
        description: "",
        priority: "medium",
        deadline: "",
        color: "#189AB4"
      });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: Partial<Project> }) => {
      const response = await apiRequest("PATCH", `/api/projects/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
    },
  });

  const formatDeadline = (deadline: string | Date | null) => {
    if (!deadline) return null;
    const date = new Date(deadline);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return "Overdue";
    if (diffDays === 0) return "Due today";
    if (diffDays === 1) return "Due tomorrow";
    if (diffDays <= 7) return `Due in ${diffDays} days`;
    return date.toLocaleDateString();
  };

  const isUrgent = (deadline: string | Date | null, priority: string) => {
    if (!deadline) return priority === "high";
    const date = new Date(deadline);
    const now = new Date();
    const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 3 || priority === "high";
  };

  const sortedProjects = projects.sort((a, b) => {
    // Sort by urgency first (deadline soon or high priority)
    const aUrgent = isUrgent(a.deadline, a.priority);
    const bUrgent = isUrgent(b.deadline, b.priority);
    
    if (aUrgent && !bUrgent) return -1;
    if (!aUrgent && bUrgent) return 1;
    
    // Then by deadline if both have one
    if (a.deadline && b.deadline) {
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    }
    if (a.deadline && !b.deadline) return -1;
    if (!a.deadline && b.deadline) return 1;
    
    // Finally by priority
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority as keyof typeof priorityOrder] - priorityOrder[a.priority as keyof typeof priorityOrder];
  });

  // Show only the most urgent projects for dashboard view
  const dashboardProjects = sortedProjects.slice(0, 4);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-baby-blue">What's Next</h2>
          <p className="text-blue-green text-sm">Your top priorities, sorted by urgency</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-blue-grotto text-navy hover:bg-blue-green">
              <Plus className="w-4 h-4 mr-2" />
              Add Project
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-effect border-blue-grotto/30">
            <DialogHeader>
              <DialogTitle className="text-baby-blue">Create New Project</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <Input
                placeholder="Project title"
                value={newProject.title}
                onChange={(e) => setNewProject(prev => ({ ...prev, title: e.target.value }))}
                className="glass-effect border-blue-grotto/30"
              />
              <Textarea
                placeholder="Project description"
                value={newProject.description}
                onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                className="glass-effect border-blue-grotto/30"
              />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-blue-green text-sm mb-2 block">Priority</label>
                  <Select value={newProject.priority} onValueChange={(value: any) => setNewProject(prev => ({ ...prev, priority: value }))}>
                    <SelectTrigger className="glass-effect border-blue-grotto/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-blue-green text-sm mb-2 block">Deadline (optional)</label>
                  <Input
                    type="date"
                    value={newProject.deadline}
                    onChange={(e) => setNewProject(prev => ({ ...prev, deadline: e.target.value }))}
                    className="glass-effect border-blue-grotto/30"
                  />
                </div>
              </div>
              <Button 
                onClick={() => createProjectMutation.mutate(newProject)}
                disabled={!newProject.title || createProjectMutation.isPending}
                className="w-full bg-blue-grotto text-navy hover:bg-blue-green"
              >
                Create Project
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Responsive Project Layout */}
      <div className="space-y-3">
        {dashboardProjects.map((project, index) => (
          <motion.div
            key={project.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`glass-effect rounded-lg p-3 md:p-4 border-l-4 cursor-pointer transition-all duration-200 hover:scale-[1.02] ${
              isUrgent(project.deadline, project.priority) 
                ? 'border-red-400 bg-red-400/10 shadow-red-400/20 shadow-lg' 
                : 'border-blue-grotto bg-blue-grotto/5'
            }`}
            onClick={() => onProjectSelected?.(project)}
          >
            {/* Mobile: Stacked Layout */}
            <div className="block md:hidden space-y-3">
              <div className="flex items-start justify-between">
                <h3 className="text-base font-semibold text-baby-blue truncate flex-1 pr-2">
                  {project.title}
                </h3>
                {isUrgent(project.deadline, project.priority) && (
                  <Flag className="w-4 h-4 text-red-400 animate-pulse flex-shrink-0" />
                )}
              </div>
              
              <div className="flex flex-wrap gap-2">
                <Badge className={`${STATUS_COLORS[project.status as keyof typeof STATUS_COLORS]} text-xs`}>
                  {project.status.replace('_', ' ')}
                </Badge>
                <Badge className={`${PRIORITY_COLORS[project.priority as keyof typeof PRIORITY_COLORS]} text-xs`}>
                  {project.priority}
                </Badge>
              </div>

              {project.description && (
                <p className="text-blue-green text-sm line-clamp-2">
                  {project.description}
                </p>
              )}
              
              {project.deadline && (
                <div className="flex items-center text-sm text-blue-green">
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  <span className={isUrgent(project.deadline, project.priority) ? "text-red-400 font-medium" : ""}>
                    {formatDeadline(project.deadline)}
                  </span>
                </div>
              )}
              
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  updateProjectMutation.mutate({
                    id: project.id,
                    updates: { 
                      status: project.status === 'not_started' ? 'in_progress' : 
                             project.status === 'in_progress' ? 'completed' : 'not_started'
                    }
                  });
                }}
                className="text-blue-grotto hover:bg-blue-grotto/20 text-sm w-full py-2"
              >
                {project.status === 'completed' ? 'Restart' : 
                 project.status === 'in_progress' ? 'Complete' : 'Start'}
              </Button>
            </div>

            {/* Desktop: Horizontal Layout */}
            <div className="hidden md:flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <Badge className={STATUS_COLORS[project.status as keyof typeof STATUS_COLORS]}>
                    {project.status.replace('_', ' ')}
                  </Badge>
                  <Badge className={PRIORITY_COLORS[project.priority as keyof typeof PRIORITY_COLORS]}>
                    {project.priority}
                  </Badge>
                  {isUrgent(project.deadline, project.priority) && (
                    <Flag className="w-3 h-3 text-red-400 animate-pulse" />
                  )}
                </div>
                
                <h3 className="text-base font-semibold text-baby-blue mb-1 truncate group-hover:text-white transition-colors">
                  {project.title}
                </h3>
                
                {project.description && (
                  <p className="text-blue-green text-sm line-clamp-1 mb-2">
                    {project.description}
                  </p>
                )}
                
                {project.deadline && (
                  <div className="flex items-center text-xs text-blue-green">
                    <CalendarIcon className="w-3 h-3 mr-1" />
                    <span className={isUrgent(project.deadline, project.priority) ? "text-red-400 font-medium" : ""}>
                      Due {formatDeadline(project.deadline)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-1 ml-4">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateProjectMutation.mutate({
                      id: project.id,
                      updates: { 
                        status: project.status === 'not_started' ? 'in_progress' : 
                               project.status === 'in_progress' ? 'completed' : 'not_started'
                      }
                    });
                  }}
                  className="text-blue-grotto hover:bg-blue-grotto/20 text-xs px-2"
                >
                  {project.status === 'completed' ? 'Restart' : 
                   project.status === 'in_progress' ? 'Complete' : 'Start'}
                </Button>
              </div>
            </div>
          </motion.div>
        ))}
        
        {sortedProjects.length > 4 && (
          <div className="text-center py-2">
            <p className="text-xs text-blue-green/70">
              Showing top 4 urgent projects • {sortedProjects.length - 4} more in backlog
            </p>
          </div>
        )}

        {projects.length === 0 && (
          <div className="text-center py-12">
            <Target className="w-16 h-16 text-blue-grotto/50 mx-auto mb-4" />
            <h3 className="text-baby-blue text-lg font-medium mb-2">No projects yet</h3>
            <p className="text-blue-green text-sm mb-4">Create your first project to start tracking bigger goals</p>
            <Button 
              onClick={() => setIsCreateOpen(true)}
              className="bg-blue-grotto text-navy hover:bg-blue-green"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Project
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
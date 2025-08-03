import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const DEFAULT_MODEL_STR = "gpt-4o";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'placeholder',
});

export interface TaskExtractionRequest {
  content: string;
}

export interface TaskExtractionResponse {
  tasks: string[];
  summary: string;
}

export interface PrioritizeTasksRequest {
  tasks: Array<{
    id: number;
    title: string;
    description: string;
    priority: string;
    deadline?: string;
    category: string;
    estimatedMinutes: number;
  }>;
  currentTime: string;
  userMessage: string;
}

export interface PrioritizeTasksResponse {
  response: string;
  recommendedTask?: {
    id: number;
    reasoning: string;
  };
}

export async function prioritizeTasks(request: PrioritizeTasksRequest): Promise<PrioritizeTasksResponse> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        response: "I'd be happy to help you prioritize, but I need the OpenAI API key to provide personalized recommendations."
      };
    }

    const systemPrompt = `You are SOL, Chris's AI focus assistant. You help prioritize tasks based on deadlines, energy levels, and context. 

Be conversational, helpful, and encouraging. Keep responses concise but actionable.

Current time: ${request.currentTime}

Available tasks:
${request.tasks.map(task => 
  `- ${task.title} (Priority: ${task.priority}, Deadline: ${task.deadline || 'None'}, Est: ${task.estimatedMinutes}min)`
).join('\n')}

Respond naturally to the user's message and suggest the most appropriate task to work on next, explaining your reasoning briefly.`;

    const response = await openai.chat.completions.create({
      model: DEFAULT_MODEL_STR,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: request.userMessage }
      ],
      temperature: 0.7,
      max_tokens: 200,
    });

    const responseText = response.choices[0].message.content || "I'm here to help you stay focused and productive.";

    // Try to recommend a task if the user is asking for guidance
    let recommendedTask;
    if (request.userMessage.toLowerCase().includes('what should') || 
        request.userMessage.toLowerCase().includes('next') ||
        request.userMessage.toLowerCase().includes('prioritize')) {
      
      // Simple prioritization: high priority + close deadline
      const sortedTasks = request.tasks.sort((a, b) => {
        const priorityWeight = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityWeight[a.priority as keyof typeof priorityWeight] || 2;
        const bPriority = priorityWeight[b.priority as keyof typeof priorityWeight] || 2;
        
        // Consider deadline urgency
        const now = new Date(request.currentTime);
        const aDeadline = a.deadline ? new Date(a.deadline) : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        const bDeadline = b.deadline ? new Date(b.deadline) : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        const aDaysLeft = (aDeadline.getTime() - now.getTime()) / (24 * 60 * 60 * 1000);
        const bDaysLeft = (bDeadline.getTime() - now.getTime()) / (24 * 60 * 60 * 1000);
        
        // Combined score: priority + urgency
        const aScore = aPriority + (aDaysLeft < 1 ? 3 : aDaysLeft < 3 ? 2 : 1);
        const bScore = bPriority + (bDaysLeft < 1 ? 3 : bDaysLeft < 3 ? 2 : 1);
        
        return bScore - aScore;
      });

      if (sortedTasks.length > 0) {
        recommendedTask = {
          id: sortedTasks[0].id,
          reasoning: `Based on priority and deadline urgency`
        };
      }
    }

    return {
      response: responseText,
      recommendedTask
    };

  } catch (error) {
    console.error("Priority suggestion error:", error);
    return {
      response: "I'm having trouble connecting right now, but I'd recommend starting with your highest priority tasks that have approaching deadlines."
    };
  }
}

export async function extractTasksFromText(request: TaskExtractionRequest): Promise<TaskExtractionResponse> {
  const systemPrompt = `You are SOL, an AI assistant that excels at finding actionable items in any text. 

Your job is to read through text (call scripts, meeting notes, emails, documents, etc.) and identify specific actionable tasks that need to be done.

Rules:
1. Extract only clear, actionable tasks - things that require someone to DO something
2. Make each task specific and actionable (not vague ideas)
3. Keep the original context and urgency when possible
4. If dates/deadlines are mentioned, include them in the task
5. If no clear tasks exist, return an empty array

Format each task as a clear, actionable statement. Examples:
- "Call John about the project update by Friday"
- "Review budget spreadsheet before the meeting"
- "Schedule follow-up with design team for next week"
- "Book conference room for presentation"

Return a JSON object with "tasks" (array of strings) and "summary" (brief explanation of what you found).`;

  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        tasks: [],
        summary: "OpenAI API key not configured. Cannot extract tasks automatically."
      };
    }

    const response = await openai.chat.completions.create({
      model: DEFAULT_MODEL_STR,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Please extract actionable tasks from this text:\n\n${request.content}` }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"tasks": [], "summary": "No tasks found"}');
    
    return {
      tasks: Array.isArray(result.tasks) ? result.tasks : [],
      summary: result.summary || "Analysis complete"
    };

  } catch (error) {
    console.error("Task extraction error:", error);
    return {
      tasks: [],
      summary: "Error processing text. Please try again or paste into SOL's chat manually."
    };
  }
}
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
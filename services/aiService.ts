
import { GoogleGenAI } from "@google/genai";
import { Project } from "../types";

export class AIService {
  private ai: GoogleGenAI;

  constructor() {
    // Following guidelines: always use new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY })
    this.ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
  }

  async askVault(query: string, projects: Project[]): Promise<string> {
    const metadata = projects.map(p => ({
      name: p.name,
      description: p.description,
      category: p.category,
      tags: p.tags,
      notes: p.notes,
      credential_types: p.credentials.map(c => c.type)
    }));

    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are ProjectVault AI. You have access to the user's project list metadata (NO SECRETS).
      User Query: "${query}"
      Project Context: ${JSON.stringify(metadata)}
      
      Respond concisely. If the user asks for a password or key, remind them you don't have access to secrets.`,
      config: {
        temperature: 0.7,
        topP: 0.95,
      }
    });

    // Following guidelines: Access text property directly, not as a method
    return response.text || "I couldn't process that request.";
  }

  async summarizeProject(project: Project): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Summarize this project professionally for a developer dashboard:
      Name: ${project.name}
      Description: ${project.description}
      Notes: ${project.notes}
      Category: ${project.category}`,
      config: { temperature: 0.4 }
    });
    // Following guidelines: Access text property directly
    return response.text || "No summary available.";
  }
}

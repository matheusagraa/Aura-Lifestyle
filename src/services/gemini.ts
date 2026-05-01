import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface CalorieAnalysis {
  description: string;
  calories: number;
  proteins: number;
  carbs: number;
  fats: number;
}

export interface TaskAnalysis {
  title: string;
  dueDate?: string;
  priority: "low" | "medium" | "high";
  aiSuggestion: string;
}

export interface AIInsight {
  category: "hydration" | "meal" | "finance" | "mood" | "fitness" | "schedule";
  title: string;
  suggestion: string;
  priority: "low" | "medium" | "high";
}

export const geminiService = {
  async analyzeMealImage(base64Image: string): Promise<CalorieAnalysis> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image,
          },
        },
        {
          text: "Analyze this meal photo. Estimate total calories, proteins, carbs, and fats. Be realistic and concise.",
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING },
            calories: { type: Type.NUMBER },
            proteins: { type: Type.NUMBER },
            carbs: { type: Type.NUMBER },
            fats: { type: Type.NUMBER },
          },
          required: ["description", "calories", "proteins", "carbs", "fats"],
        },
      },
    });

    return JSON.parse(response.text);
  },

  async parseVoiceToTask(text: string): Promise<TaskAnalysis> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          text: `Convert this voice command into a structured task: "${text}". Current time: ${new Date().toISOString()}.
          Return JSON with title, optional dueDate, priority, and a short aiSuggestion on why this is important or how to optimize it.`,
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            dueDate: { type: Type.STRING, description: "ISO date string" },
            priority: { type: Type.STRING, enum: ["low", "medium", "high"] },
            aiSuggestion: { type: Type.STRING },
          },
          required: ["title", "priority", "aiSuggestion"],
        },
      },
    });

    return JSON.parse(response.text);
  },

  async getProactiveInsights(userData: any): Promise<AIInsight[]> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          text: `Based on the following user data, provide 3-5 proactive insights for their well-being, finances, and lifestyle.
          User Data: ${JSON.stringify(userData)}.
          Focus on hydration goals (2100ml), workout habits, spending patterns, and mood trends.
          Be inspiring, futuristic, and actionable.`,
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING, enum: ["hydration", "meal", "finance", "mood", "fitness", "schedule"] },
              title: { type: Type.STRING },
              suggestion: { type: Type.STRING },
              priority: { type: Type.STRING, enum: ["low", "medium", "high"] },
            },
            required: ["category", "title", "suggestion", "priority"],
          },
        },
      },
    });

    return JSON.parse(response.text);
  },

  async getWorkoutPlan(userGoal: string, recentHistory: any[]): Promise<any> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          text: `Generate a workout plan inspired by workout.cool/pt for the following goal: "${userGoal}".
          Recent History: ${JSON.stringify(recentHistory)}.
          Include 4-5 specifically effective exercises with sets and reps, and a motivational tip.`,
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            planName: { type: Type.STRING },
            exercises: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  sets: { type: Type.NUMBER },
                  reps: { type: Type.NUMBER },
                  cue: { type: Type.STRING },
                },
                required: ["name", "sets", "reps"],
              },
            },
            motivationalTip: { type: Type.STRING },
          },
          required: ["planName", "exercises", "motivationalTip"],
        },
      },
    });

    return JSON.parse(response.text);
  },
};


import { GoogleGenAI } from "@google/genai";
import { AppState, Task, DailyLog } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getAIInsights = async (state: AppState) => {
  const recentLogs = state.logs.slice(-50); 
  const taskSummary = state.tasks.map(t => `${t.title} (${t.category})`).join(', ');

  const prompt = `
    Analyze this user's productivity data for their lifelong personal habit tracker.
    Tasks Tracked: ${taskSummary}
    Recent Activity Logs: ${JSON.stringify(recentLogs)}
    
    Based on this data, provide:
    1. A motivational daily message (max 20 words).
    2. A short weekly analysis of strengths and weaknesses.
    3. Three specific suggestions for optimizing their long-term habits.
    
    Format the response as clear, encouraging markdown.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text || "Every small step counts. Consistency is the key to building the life you want.";
  } catch (error) {
    console.error("AI Insight Error:", error);
    return "Keep up the great work! You're making progress every day toward your long-term goals.";
  }
};

export const getWeeklyCoachFeedback = async (state: AppState) => {
  const prompt = `
    Act as a high-performance productivity coach. 
    Review the following task completion history for the user.
    Identify patterns: Which categories are being neglected? Which priorities are consistently ignored?
    Data: ${JSON.stringify(state.logs.slice(-30))}
    Tasks: ${JSON.stringify(state.tasks)}

    Provide a 200-word executive summary for their review, focusing on sustainable long-term growth.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    return "Focus on the basics. High-priority tasks are your foundation for a successful life.";
  }
};

import { GoogleGenAI } from "@google/genai";
import { GeminiModel } from '../types';

let genAI: GoogleGenAI | null = null;

export const initializeGemini = (apiKey: string) => {
  genAI = new GoogleGenAI({ apiKey });
};

// --- CORE UTILS ---

const getModel = (modelName: string) => {
  if (!genAI) throw new Error("Gemini not initialized");
  return genAI.models;
};

// --- HOLODECK ---

export const generateAuditScenario = async (topic: string, model: string = GeminiModel.FLASH): Promise<string> => {
  const prompt = `
    You are a Senior ISO 13485 Lead Auditor simulation. 
    Create a realistic audit scenario for a medical device company specializing in: "${topic}".
    
    Return the response as a JSON object with this structure (do not use Markdown code blocks, just raw JSON):
    {
      "title": "Company Name and Audit Title",
      "industry": "Specific Industry Niche",
      "findings": [
        {
          "id": "NC-001",
          "type": "Major" | "Minor" | "Observation",
          "clause": "Relevant ISO Clause",
          "description": "Detailed finding description",
          "riskLevel": "High" | "Medium" | "Low"
        }
      ]
    }
    Generate at least 3 findings.
  `;

  const response = await getModel(model).generateContent({
    model,
    contents: prompt,
    config: { responseMimeType: 'application/json' }
  });
  return response.text || "{}";
};

export const analyzeFile = async (
  fileData: string, 
  mimeType: string, 
  prompt: string, 
  model: string = GeminiModel.PRO
): Promise<string> => {
  const parts = [
    {
      inlineData: {
        mimeType: mimeType,
        data: fileData
      }
    },
    { text: prompt }
  ];

  const response = await getModel(model).generateContent({
    model,
    contents: { parts }
  });
  return response.text || "";
};

// --- TRANSLATOR ---

export const translateAuditText = async (text: string, targetLang: string): Promise<string> => {
  const prompt = `
    Role: Expert Medical Device Translator.
    Task: Translate the following technical audit text to ${targetLang}.
    Constraint: Maintain strict ISO 13485 and regulatory terminology accuracy.
    Text: "${text}"
  `;
  const response = await getModel(GeminiModel.FLASH).generateContent({
    model: GeminiModel.FLASH,
    contents: prompt
  });
  return response.text || "";
};

// --- SUBSPACE / CHAT ---

export const subspaceChat = async (history: {role: string, parts: {text: string}[]}[], newMessage: string, context: string, model: string = GeminiModel.FLASH) => {
  const systemInstruction = `
    You are the "AuditFlow Computer". Database: ISO 13485, GMP, MDSAP.
    Context: ${context}
    Style: Efficient, Star Trek Computer.
  `;
  
  const validHistory = history.filter(h => h.role === 'user' || h.role === 'model');

  const chat = genAI!.chats.create({
    model,
    config: { systemInstruction },
    history: validHistory as any 
  });

  const response = await chat.sendMessage({ message: newMessage });
  return response.text || "";
};

// --- NOTE KEEPER MAGIC ---

export const runNoteMagic = async (
  currentNote: string, 
  magicType: 'transform' | 'mindgraph' | 'wordgraph' | 'keywords' | 'colors', 
  params: string = '', 
  model: string = GeminiModel.FLASH
): Promise<string> => {
  
  let prompt = "";
  
  switch(magicType) {
    case 'transform':
      prompt = `
        Refine the following note. Organize it into clean, structured Markdown. 
        Use headers, bullet points, and bold text for emphasis. 
        IMPORTANT: Highlight key technical terms or important concepts by wrapping them in <span style="color: coral">...</span>.
        
        Note content:
        ${currentNote}
      `;
      break;
    case 'mindgraph':
      prompt = `
        Based on the note below, generate a Mermaid JS mindmap code block.
        Return ONLY the mermaid code inside a markdown code block labeled 'mermaid'.
        Do not include explanation.
        
        Note content:
        ${currentNote}
      `;
      break;
    case 'wordgraph':
      prompt = `
        Create a concept relationship list (Word Graph) from the note.
        Format as a Markdown list where parent concepts have sub-bullets.
        
        Note content:
        ${currentNote}
      `;
      break;
    case 'keywords':
      prompt = `
        Identify the top 10 most critical keywords from the note below.
        Return the original note, but wrap these specific keywords in <span style="color: coral">...</span>.
        User specific keywords to look for: ${params}
        
        Note content:
        ${currentNote}
      `;
      break;
    case 'colors':
      prompt = `
        Rewrite the note. Wrap the keywords specified below in spans with the specified color.
        Keywords/Colors instructions: ${params}
        (Example format expected from user: "Validation: red, Verification: blue")
        
        Note content:
        ${currentNote}
      `;
      break;
  }

  const response = await getModel(model).generateContent({
    model,
    contents: prompt
  });
  return response.text || "";
};
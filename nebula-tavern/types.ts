export interface Message {
  id: string;
  role: 'user' | 'model';
  characterId?: string; // ID of the character speaking (if model)
  content: string;
  timestamp: number;
  imageUrl?: string;
  audioUrl?: string;
  isThinking?: boolean;
}

// Compatible with TavernAI character card format (V2)
export interface Character {
  id: string;
  name: string;
  avatar: string; // Base64 or URL
  description: string;
  first_mes: string;
  personality: string;
  scenario: string;
  mes_example: string;
  system_prompt_override?: string;
}

export interface WorldInfoEntry {
  id: string;
  keys: string[];
  content: string;
  enabled: boolean;
  isConstant?: boolean; // If true, always inject regardless of keywords
}

export interface WorldBook {
  id: string;
  name: string;
  entries: WorldInfoEntry[];
}

export interface UsageStats {
  inputTokens: number;
  outputTokens: number;
  totalCostEstimate: number;
}

export enum ModelType {
  Flash = 'gemini-3-flash-preview',
  Pro = 'gemini-3-pro-preview',
}

export type ApiProvider = 'gemini' | 'openai';

export interface AppSettings {
  // API Settings
  apiProvider: ApiProvider;
  
  // Gemini Specific
  geminiModel: ModelType;
  
  // OpenAI / Custom Specific
  openaiBaseUrl: string;
  openaiApiKey: string;
  openaiModel: string; // e.g., 'gpt-4', 'deepseek-chat', 'claude-3-5-sonnet'

  // Common Generation Settings
  temperature: number;
  maxOutputTokens: number;
  contextLimit: number;
  
  // Features
  enableTTS: boolean;
  enableThinking: boolean;
  thinkingBudget: number;
  activeWorldBooks: string[]; // IDs of active worldbooks
  stylePrompt: string; // Current style modifier (e.g. "Gothic, dark")
}
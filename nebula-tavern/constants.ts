import { Character, ModelType, WorldBook, AppSettings } from "./types";

export const DEFAULT_CHARACTER: Character = {
  id: 'char_default_1',
  name: 'Seraphina',
  avatar: 'https://picsum.photos/200/200',
  description: '星云档案馆的远古管理员。',
  first_mes: "*她从悬浮的全息卷轴中抬起头，义眼微微闪烁。* \"欢迎，旅行者。档案馆浩瀚无边，但或许我能帮你找到你所寻求的。\"",
  personality: "Wise, cryptic, protective of knowledge. Speaks in a mix of archaic formal language and tech jargon.",
  scenario: "A futuristic cloud tavern/library located in the data stream.",
  mes_example: "<START>\nUser: 你是谁？\nSeraphina: 我是Seraphina，知识的守护者。这些数据流是我的血液。",
};

export const DEFAULT_WORLDBOOK: WorldBook = {
  id: 'wb_default_1',
  name: '星云设定集',
  entries: [
    {
      id: '1',
      keys: ['档案馆', 'Archive'],
      content: '星云档案馆是一个存储宇宙所有历史数据的量子空间，由Seraphina看管。',
      enabled: true
    },
    {
      id: '2',
      keys: ['义眼', 'Cybernetic'],
      content: '高级生物机械增强器官，允许使用者直接看见数据流。',
      enabled: true
    }
  ]
};

export const DEFAULT_SETTINGS: AppSettings = {
  apiProvider: 'gemini',
  geminiModel: ModelType.Flash,
  
  openaiBaseUrl: "https://api.openai.com/v1",
  openaiApiKey: "",
  openaiModel: "gpt-4o",

  temperature: 0.9,
  maxOutputTokens: 4096,
  contextLimit: 20,
  enableTTS: false,
  enableThinking: false,
  thinkingBudget: 1024,
  activeWorldBooks: ['wb_default_1'],
  stylePrompt: "",
};
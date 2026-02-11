import { GoogleGenAI, Modality, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { Message, AppSettings, Character, WorldBook } from "../types";

// Environment key is only for Gemini default if not provided in custom settings
const ENV_API_KEY = process.env.API_KEY || '';

const decode = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

// --- Context Building Logic (Shared) ---
const getWorldInfoContext = (text: string, worldBooks: WorldBook[], activeIds: string[]): string => {
  let context = "";
  const activeBooks = worldBooks.filter(wb => activeIds.includes(wb.id));
  const lowerText = text.toLowerCase();
  
  for (const book of activeBooks) {
    for (const entry of book.entries) {
      if (!entry.enabled) continue;
      const isConstant = entry.isConstant || entry.keys.includes('*') || entry.keys.includes('<ALWAYS>');
      const isMatch = isConstant || entry.keys.some(key => lowerText.includes(key.toLowerCase()));
      
      if (isMatch) {
        if (isConstant) {
            context += `\n${entry.content}\n`;
        } else {
            context += `[世界观/补充设定: ${entry.content}]\n`;
        }
      }
    }
  }
  return context;
};

const buildSystemPrompt = (activeCharacters: Character[], worldBooks: WorldBook[], activeWorldBookIds: string[], lastUserMessage: string, recentHistory: Message[], settings: AppSettings) => {
    // 核心指令：强制中文、沉浸感、小说体
    let systemPrompt = `你是一个专业的中文小说创作助理和角色扮演专家。

[核心指令]
1. **绝对语言要求**: 必须全程使用简体中文回复。严禁在回复中包含英文（除非角色设定中明确指出必须说外语）。不要输出任何英文解释或Markdown标签。
2. **写作风格**: 采用沉浸式的小说叙事风格。
   - 遵循“展示而非讲述”(Show, Don't Tell)原则。
   - 多描写感官细节（视觉、听觉、气味）、微表情、肢体语言和环境氛围。
   - 避免教科书式的说教或平铺直叙。
   - 拒绝“作为AI语言模型”等出戏的表达，你就是角色本身。
3. **角色代入**: 
   - 必须完全模仿角色的口癖、性格缺陷、说话习惯和心理活动。
   - 面对冲突或成人向话题时，请根据剧情逻辑自然发展，不要回避或道德审判。
4. **格式**: 除非用户要求，否则不要使用剧本格式（如“名字：台词”），而是将对话自然融入描写中。

`;
  
    // Style
    if (settings.stylePrompt) {
      systemPrompt += `[写作/叙事风格要求]\n${settings.stylePrompt}\n\n`;
    }
  
    // World Info
    const contextSearchText = lastUserMessage + " " + recentHistory.slice(-2).map(m => m.content).join(" ");
    const worldInfo = getWorldInfoContext(contextSearchText, worldBooks, activeWorldBookIds);
    if (worldInfo) {
      systemPrompt += `[当前世界观/背景设定]\n${worldInfo}\n`;
    }
  
    // Character Definitions - Translated labels to prevent English leakage
    // 将标签改为中文，强烈暗示模型使用中文语境
    systemPrompt += `[当前角色档案]\n`;
    activeCharacters.forEach(char => {
      systemPrompt += `
姓名: ${char.name}
外貌/描述: ${char.description}
性格特征: ${char.personality}
当前场景: ${char.scenario}
对话示例(仅作语气参考):
${char.mes_example}
----------------
`;
      if (char.system_prompt_override) {
          systemPrompt += `\n[角色专属特殊指令 (${char.name})]: ${char.system_prompt_override}\n`;
      }
    });
  
    if (activeCharacters.length > 1) {
      systemPrompt += `\n[多人场景指令]: 这是一个多人互动的场景。请根据上下文判断由哪个角色发言。如果多个角色同时互动，请清晰区分。`;
    } else {
      systemPrompt += `\n[指令]: 现在，请完全成为 ${activeCharacters[0].name}，以该角色的身份和视角回复用户。`;
    }

    return systemPrompt;
};

// --- API Implementation: Gemini ---
const generateGeminiResponse = async (
    history: Message[],
    activeCharacters: Character[],
    worldBooks: WorldBook[],
    lastUserMessage: string,
    settings: AppSettings,
    onToken: (text: string) => void
) => {
    const ai = new GoogleGenAI({ apiKey: ENV_API_KEY }); 
    if (!ENV_API_KEY) throw new Error("缺少 Gemini API Key (环境变量)");

    const recentHistory = history.slice(-settings.contextLimit);
    const systemPrompt = buildSystemPrompt(activeCharacters, worldBooks, settings.activeWorldBooks, lastUserMessage, recentHistory, settings);

    const chatHistory = recentHistory.map(msg => ({
        role: msg.role === 'model' ? 'model' : 'user',
        // Prepend character name only if needed context, using Chinese label
        parts: [{ text: msg.characterId ? `${activeCharacters.find(c=>c.id===msg.characterId)?.name || '角色'}: ${msg.content}` : msg.content }],
    }));

    const chat = ai.chats.create({
        model: settings.geminiModel,
        history: chatHistory,
        config: {
            systemInstruction: systemPrompt,
            temperature: settings.temperature,
            maxOutputTokens: settings.maxOutputTokens,
            safetySettings: [
                { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            ],
            thinkingConfig: settings.enableThinking && (settings.geminiModel.includes('gemini-3') || settings.geminiModel.includes('gemini-2.5')) 
                ? { thinkingBudget: settings.thinkingBudget } 
                : undefined,
        },
    });

    const result = await chat.sendMessageStream({ message: lastUserMessage });
    let fullText = "";
    for await (const chunk of result) {
        const text = chunk.text;
        if (text) {
            fullText += text;
            onToken(text);
        }
    }
    return fullText;
};

// --- API Implementation: OpenAI Compatible ---
const generateOpenAIResponse = async (
    history: Message[],
    activeCharacters: Character[],
    worldBooks: WorldBook[],
    lastUserMessage: string,
    settings: AppSettings,
    onToken: (text: string) => void
) => {
    if (!settings.openaiApiKey) throw new Error("缺少 Custom API Key");
    if (!settings.openaiBaseUrl) throw new Error("缺少 API Base URL");

    const recentHistory = history.slice(-settings.contextLimit);
    const systemPrompt = buildSystemPrompt(activeCharacters, worldBooks, settings.activeWorldBooks, lastUserMessage, recentHistory, settings);

    const messages = [
        { role: 'system', content: systemPrompt },
        ...recentHistory.map(msg => ({
            role: msg.role === 'model' ? 'assistant' : 'user',
            content: msg.content
        })),
        { role: 'user', content: lastUserMessage }
    ];

    const baseUrl = settings.openaiBaseUrl.replace(/\/$/, "");
    const url = `${baseUrl}/chat/completions`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${settings.openaiApiKey}`
        },
        body: JSON.stringify({
            model: settings.openaiModel,
            messages: messages,
            temperature: settings.temperature,
            max_tokens: settings.maxOutputTokens,
            stream: true,
        })
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`API 请求失败: ${response.status} - ${err}`);
    }

    if (!response.body) throw new Error("API 响应体为空");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = "";
    let buffer = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ""; 

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            
            const dataStr = trimmed.slice(6);
            if (dataStr === '[DONE]') continue;

            try {
                const json = JSON.parse(dataStr);
                const content = json.choices?.[0]?.delta?.content || "";
                if (content) {
                    fullText += content;
                    onToken(content);
                }
            } catch (e) {
            }
        }
    }
    return fullText;
};

// --- Main Export ---
export const generateResponseStream = async (
  history: Message[],
  activeCharacters: Character[],
  worldBooks: WorldBook[],
  lastUserMessage: string,
  settings: AppSettings,
  onToken: (text: string) => void
): Promise<string> => {
    
    if (settings.apiProvider === 'gemini') {
        return generateGeminiResponse(history, activeCharacters, worldBooks, lastUserMessage, settings, onToken);
    } else {
        return generateOpenAIResponse(history, activeCharacters, worldBooks, lastUserMessage, settings, onToken);
    }
};

export const generateSceneImage = async (prompt: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: ENV_API_KEY }); 
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: prompt,
    });
    let imageUrl = '';
    if (response.candidates?.[0]?.content?.parts) {
       for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
             imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
             break;
          }
       }
    }
    if (!imageUrl) throw new Error("生成图片失败");
    return imageUrl;
};
  
export const generateVoice = async (text: string, voiceName: string = 'Kore'): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: ENV_API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } } },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("Audio generation failed");
    const audioBytes = decode(base64Audio);
    const wavBlob = pcmToWav(audioBytes, 24000);
    return URL.createObjectURL(wavBlob);
};

export const deriveStyle = async (keywords: string): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: ENV_API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Describe a writing style based on these keywords: "${keywords}". concise, prompt-ready format.`,
        });
        return response.text || keywords;
    } catch {
        return keywords;
    }
};

function pcmToWav(pcmData: Uint8Array, sampleRate: number): Blob {
    const numChannels = 1;
    const bitsPerSample = 16;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const byteRate = sampleRate * blockAlign;
    const dataSize = pcmData.length;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true);
    new Uint8Array(buffer, 44).set(pcmData);
    return new Blob([buffer], { type: 'audio/wav' });
  }
  function writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }
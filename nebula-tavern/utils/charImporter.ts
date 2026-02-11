import { Character, WorldBook } from "../types";

/**
 * Imports a character from a file (JSON or PNG).
 * Enforces Character Card V2 Spec for JSON files.
 */
export const importCharacter = async (file: File): Promise<Character | null> => {
  try {
    let json: any;
    // Default avatar if none provided (e.g. JSON import)
    let avatarUrl = `https://picsum.photos/seed/${Date.now()}/200`;

    // 1. Handle PNG (Tavern Card with embedded JSON)
    if (file.name.toLowerCase().endsWith('.png')) {
      const arrayBuffer = await file.arrayBuffer();
      const textChunks = extractPngTextChunks(arrayBuffer);
      
      const charaChunk = textChunks.find(c => c.keyword === 'chara');
      if (!charaChunk) {
        throw new Error("PNG 图片中未找到 'chara' 数据块 (非标准 Tavern 格式)");
      }

      try {
        // Decode Base64 -> UTF-8 String -> JSON
        const decoded = atob(charaChunk.text);
        const bytes = Uint8Array.from(decoded, c => c.charCodeAt(0));
        const jsonString = new TextDecoder('utf-8').decode(bytes);
        json = JSON.parse(jsonString);
        
        // Use the uploaded image itself as the avatar
        avatarUrl = URL.createObjectURL(file);
      } catch (decodeErr) {
        console.error("PNG Decode Error", decodeErr);
        throw new Error("角色卡数据损坏 (Base64/UTF-8 解码失败)");
      }
    } 
    // 2. Handle JSON (Strict V2 Check)
    else if (file.name.toLowerCase().endsWith('.json')) {
      const text = await file.text();
      try {
        json = JSON.parse(text);
      } catch (parseErr) {
        throw new Error("无法解析 JSON 文件，请检查文件内容是否完整");
      }

      // Check for V2 Spec
      if (json.spec !== 'chara_card_v2') {
         throw new Error("不支持的卡片格式。请使用符合 V2 规范的 JSON 文件 (需包含 \"spec\": \"chara_card_v2\")。");
      }
    } 
    else {
      throw new Error("仅支持 .png 或 .json 格式的角色卡");
    }

    // 3. Normalize Data
    return normalizeCharacter(json, avatarUrl);

  } catch (e) {
    console.error("Character Import Error:", e);
    alert(`导入失败: ${e instanceof Error ? e.message : "未知错误"}`);
    return null;
  }
};

/**
 * Imports a WorldBook from a file (JSON or TXT).
 * Handles:
 * 1. Standard WorldInfo JSON (entries array/object)
 * 2. SillyTavern Presets ('prompts' array) -> Converts to "Constant" entries
 * 3. Robust JSON extraction (finds first {/[ and last }/]) to handle garbage text.
 */
export const importWorldBook = async (file: File): Promise<WorldBook | null> => {
    try {
        const rawText = await file.text();
        // Remove Byte Order Mark (BOM)
        const text = rawText.replace(/^\uFEFF/, '').trim();

        let json: any;
        try {
            json = JSON.parse(text);
        } catch (e) {
            // Fallback: Try to find valid JSON object/array within the text
            // This helps if the file has header/footer text or other garbage
            const firstBrace = text.indexOf('{');
            const firstBracket = text.indexOf('[');
            const lastBrace = text.lastIndexOf('}');
            const lastBracket = text.lastIndexOf(']');
            
            let start = -1;
            let end = -1;
            
            // Heuristic: Pick the earliest start character
            if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
                start = firstBrace;
                end = lastBrace;
            } else if (firstBracket !== -1) {
                start = firstBracket;
                end = lastBracket;
            }

            if (start !== -1 && end !== -1 && end > start) {
                try {
                    const extracted = text.substring(start, end + 1);
                    json = JSON.parse(extracted);
                } catch (e2) {
                    throw new Error("文件内容不是有效的 JSON 格式 (提取失败)");
                }
            } else {
                throw new Error("无法在文件中找到有效的 JSON 对象");
            }
        }
        
        let validEntries: any[] = [];
        let bookName = (json.name || json.originalName || file.name).replace(/\.(json|txt)$/i, '');

        // CASE A: SillyTavern Preset (contains "prompts" array)
        if (Array.isArray(json.prompts)) {
            // Treat these as "Global/Constant" entries
            validEntries = json.prompts.map((p: any) => {
                const name = p.name || "Prompt";
                return {
                    id: p.identifier || Date.now().toString() + Math.random(),
                    keys: ['*'], // Wildcard key
                    content: p.content || "",
                    enabled: p.enabled !== false,
                    isConstant: true, // Mark as always active
                    // Append name to content for visibility if needed, or just keep content
                    comment: name 
                };
            }).filter((e: any) => !!e.content);

            // Append "Preset" to name to distinguish
            if (!bookName.includes("Preset")) bookName += " (Preset)";
        } 
        // CASE B: Standard WorldInfo
        else {
            let entriesList: any[] = [];
            
            if (Array.isArray(json)) {
                entriesList = json;
            } else if (json.entries) {
                entriesList = Array.isArray(json.entries) ? json.entries : Object.values(json.entries);
            } else if (json.data) {
                entriesList = Array.isArray(json.data) ? json.data : Object.values(json.data);
            } else if (typeof json === 'object') {
                entriesList = Object.values(json);
            }

            validEntries = entriesList.filter((e: any) => {
                 if (!e || typeof e !== 'object') return false;
                 // Normalize field access
                 const keys = e.keys || e.key || e.keyword || e.keywords || e.tag || e.tags;
                 const content = e.content || e.entry || e.description || e.text || e.comment;
                 const hasContent = !!content;
                 // In standard WI, we expect keys, but we'll accept constant entries too
                 const hasKeys = keys && (Array.isArray(keys) ? keys.length > 0 : !!String(keys));
                 const isConstant = e.constant || e.isConstant || (keys && (keys.includes('*') || keys === '*'));
                 
                 return hasContent && (hasKeys || isConstant);
            }).map((e: any) => {
                const keysRaw = e.keys || e.key || e.keyword || e.keywords || e.tag || e.tags || [];
                let keys: string[] = [];
                
                if (Array.isArray(keysRaw)) {
                    keys = keysRaw.map(k => String(k));
                } else if (typeof keysRaw === 'string') {
                    keys = keysRaw.split(',').map(k => k.trim()).filter(k => k);
                } else {
                    keys = keysRaw ? [String(keysRaw)] : [];
                }
                
                const content = e.content || e.entry || e.description || e.text || e.comment || "";
                const isConstant = !!(e.constant || e.isConstant || keys.includes('*'));

                return {
                    id: (e.uid || e.id || Date.now() + Math.random()).toString(),
                    keys: isConstant && keys.length === 0 ? ['*'] : keys, 
                    content: content,
                    enabled: e.enabled !== false,
                    isConstant: isConstant
                };
            });
        }

        if (validEntries.length === 0) {
            console.warn("Parsed JSON:", json);
            throw new Error("文件不包含有效的条目 (找不到 keys, content 或 prompts)");
        }

        return {
            id: Date.now().toString(),
            name: bookName,
            entries: validEntries
        };
    } catch (e) {
        console.error("Worldbook Import Error", e);
        alert(`导入失败: ${e instanceof Error ? e.message : "格式错误"}`);
        return null;
    }
};

// --- Helpers ---

const normalizeCharacter = (json: any, avatarUrl: string): Character => {
    const root = (json.spec === 'chara_card_v2' && json.data) ? json.data : json;
    
    return {
        id: (root.name || "char") + "_" + Date.now().toString(36),
        name: root.name || "Unknown Character",
        description: root.description || "",
        personality: root.personality || "",
        scenario: root.scenario || "",
        first_mes: root.first_mes || "",
        mes_example: root.mes_example || "",
        avatar: avatarUrl,
        system_prompt_override: root.system_prompt || root.system_prompt_override || ""
    };
};

const extractPngTextChunks = (buffer: ArrayBuffer) => {
  const view = new DataView(buffer);
  if (view.getUint32(0) !== 0x89504E47 || view.getUint32(4) !== 0x0D0A1A0A) {
    throw new Error("无效的 PNG 文件");
  }
  const chunks = [];
  let offset = 8; 
  const decoder = new TextDecoder('utf-8');
  while (offset < view.byteLength) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(
      view.getUint8(offset + 4), view.getUint8(offset + 5),
      view.getUint8(offset + 6), view.getUint8(offset + 7)
    );
    if (type === 'tEXt') {
        const dataOffset = offset + 8;
        let nullSeparatorIndex = -1;
        for (let i = 0; i < length; i++) {
            if (view.getUint8(dataOffset + i) === 0) {
                nullSeparatorIndex = i;
                break;
            }
        }
        if (nullSeparatorIndex !== -1) {
            const keywordBytes = new Uint8Array(buffer, dataOffset, nullSeparatorIndex);
            const keyword = decoder.decode(keywordBytes);
            const textBytes = new Uint8Array(buffer, dataOffset + nullSeparatorIndex + 1, length - (nullSeparatorIndex + 1));
            const text = decoder.decode(textBytes);
            chunks.push({ keyword, text });
        }
    }
    offset += 12 + length;
  }
  return chunks;
};
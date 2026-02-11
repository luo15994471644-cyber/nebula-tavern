import React, { useState, useEffect } from 'react';
import { Character, Message, AppSettings, UsageStats, WorldBook } from './types';
import { DEFAULT_CHARACTER, DEFAULT_SETTINGS, DEFAULT_WORLDBOOK } from './constants';
import { generateResponseStream, generateSceneImage, generateVoice } from './services/geminiService';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { InputArea } from './components/InputArea';
import { SettingsPanel } from './components/SettingsPanel';

const App: React.FC = () => {
  // --- State ---
  const [characters, setCharacters] = useState<Character[]>([DEFAULT_CHARACTER]);
  const [activeCharIds, setActiveCharIds] = useState<string[]>([DEFAULT_CHARACTER.id]);
  const [worldBooks, setWorldBooks] = useState<WorldBook[]>([DEFAULT_WORLDBOOK]);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<UsageStats>({ inputTokens: 0, outputTokens: 0, totalCostEstimate: 0 });
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  // --- Persistence ---
  useEffect(() => {
    const saved = localStorage.getItem('nebula_v2_data');
    if (saved) {
        const data = JSON.parse(saved);
        setCharacters(data.characters || [DEFAULT_CHARACTER]);
        setActiveCharIds(data.activeCharIds || [DEFAULT_CHARACTER.id]);
        setMessages(data.messages || []);
        setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
        setWorldBooks(data.worldBooks || [DEFAULT_WORLDBOOK]);
    } else {
        // Init greeting
        setMessages([{
            id: 'init', role: 'model', content: DEFAULT_CHARACTER.first_mes, timestamp: Date.now(), characterId: DEFAULT_CHARACTER.id
        }]);
    }
  }, []);

  useEffect(() => {
      const data = { characters, activeCharIds, messages, settings, worldBooks };
      localStorage.setItem('nebula_v2_data', JSON.stringify(data));
  }, [characters, activeCharIds, messages, settings, worldBooks]);

  // --- Logic ---

  const updateStats = (newOutputChars: number) => {
    const outputTokens = Math.ceil(newOutputChars / 4);
    // Determine the current model based on the provider to estimate costs correctly
    const currentModel = settings.apiProvider === 'gemini' ? settings.geminiModel : settings.openaiModel;
    const isPro = currentModel.toLowerCase().includes('pro') || currentModel.toLowerCase().includes('gpt-4');
    const costPerMillion = isPro ? 5.00 : 0.40;
    const cost = (outputTokens / 1_000_000) * costPerMillion;
    setStats(prev => ({
      ...prev,
      outputTokens: prev.outputTokens + outputTokens,
      tokenCount: prev.outputTokens + outputTokens,
      totalCostEstimate: prev.totalCostEstimate + cost
    }));
  };

  const handleSendMessage = async (text: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now()
    };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsStreaming(true);

    try {
      const activeChars = characters.filter(c => activeCharIds.includes(c.id));
      if (activeChars.length === 0) throw new Error("请先选择一个角色");

      let currentResponse = "";
      const modelMsgId = (Date.now() + 1).toString();
      
      const responderId = activeChars.length === 1 ? activeChars[0].id : undefined;

      setMessages(prev => [...prev, {
        id: modelMsgId,
        role: 'model',
        content: '',
        timestamp: Date.now(),
        characterId: responderId
      }]);

      const fullText = await generateResponseStream(
        newHistory,
        activeChars,
        worldBooks,
        text,
        settings,
        (token) => {
          currentResponse += token;
          setMessages(prev => prev.map(m => 
            m.id === modelMsgId ? { ...m, content: currentResponse } : m
          ));
          updateStats(token.length);
        }
      );

      // Simple Auto-TTS (First 300 chars match to voice)
      if (settings.enableTTS && fullText.length < 300) { 
         try {
           const audioUrl = await generateVoice(fullText);
           setMessages(prev => prev.map(m => m.id === modelMsgId ? { ...m, audioUrl } : m));
           new Audio(audioUrl).play().catch(() => {});
         } catch (e) { console.error(e); }
      }

    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        content: `*[系统错误: ${error instanceof Error ? error.message : "未知错误"}]*`,
        timestamp: Date.now()
      }]);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleGenerateImage = async () => {
    const recentContext = messages.slice(-3).map(m => m.content).join(" ");
    const prompt = `Anime style, visual novel background, ${recentContext}, high quality, detailed`;
    setIsStreaming(true);
    try {
       const imageUrl = await generateSceneImage(prompt);
       setMessages(prev => [...prev, {
         id: Date.now().toString(),
         role: 'model',
         content: '',
         imageUrl: imageUrl,
         timestamp: Date.now()
       }]);
    } catch (e) { alert("绘图失败"); } 
    finally { setIsStreaming(false); }
  };

  const handleReset = () => {
    if (confirm("确定要重置聊天记录吗？")) {
       const active = characters.find(c => activeCharIds.includes(c.id)) || characters[0];
       setMessages([{
         id: 'init', role: 'model', content: active.first_mes, timestamp: Date.now(), characterId: active.id
       }]);
    }
  };

  // --- Handlers ---
  const handleImportChar = (char: Character) => {
      setCharacters(prev => [...prev, char]);
      setActiveCharIds([char.id]); // Switch to new char
      setMessages([{
          id: 'init', role: 'model', content: char.first_mes, timestamp: Date.now(), characterId: char.id
      }]);
  };

  const handleDeleteChar = (id: string) => {
      // 1. Determine new character list based on CURRENT state (not prev)
      const newChars = characters.filter(c => c.id !== id);
      
      // If we deleted the last one, revert to default
      const finalChars = newChars.length === 0 ? [DEFAULT_CHARACTER] : newChars;

      // 2. Determine new active ID
      let newActiveIds = activeCharIds.filter(cid => cid !== id);
      
      // If we deleted a character that was currently active
      if (activeCharIds.includes(id)) {
          // If no active characters remain (e.g. we deleted the only one active)
          if (newActiveIds.length === 0) {
              // Default to the first character in the NEW list
              newActiveIds = [finalChars[0].id];
          }
      }

      // 3. Update State atomically
      setCharacters(finalChars);
      setActiveCharIds(newActiveIds);
  };

  const handleToggleChar = (id: string) => {
      if (activeCharIds.includes(id)) {
          if (activeCharIds.length > 1) setActiveCharIds(prev => prev.filter(cid => cid !== id));
      } else {
          setActiveCharIds(prev => [...prev, id]);
      }
  };

  const handleImportWorldBook = (wb: WorldBook) => {
      setWorldBooks(prev => [...prev, wb]);
      setSettings(prev => ({
          ...prev,
          activeWorldBooks: [...prev.activeWorldBooks, wb.id]
      }));
  };

  const handleToggleWorldBook = (id: string) => {
      setSettings(prev => {
          const isActive = prev.activeWorldBooks.includes(id);
          return {
              ...prev,
              activeWorldBooks: isActive 
                 ? prev.activeWorldBooks.filter(wbId => wbId !== id)
                 : [...prev.activeWorldBooks, id]
          };
      });
  };

  const handleUpdateWorldBookEntry = (wbId: string, entryId: string, enabled: boolean) => {
      setWorldBooks(prevBooks => prevBooks.map(wb => {
          if (wb.id !== wbId) return wb;
          return {
              ...wb,
              entries: wb.entries.map(entry => 
                  entry.id === entryId ? { ...entry, enabled } : entry
              )
          };
      }));
  };

  const handleDeleteWorldBook = (id: string) => {
      setWorldBooks(prev => prev.filter(wb => wb.id !== id));
      setSettings(prev => ({
          ...prev,
          activeWorldBooks: prev.activeWorldBooks.filter(wbId => wbId !== id)
      }));
  };

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100 overflow-hidden font-sans">
      <Sidebar 
        characters={characters}
        activeCharIds={activeCharIds}
        worldBooks={worldBooks}
        activeWorldBookIds={settings.activeWorldBooks}
        isOpen={isSidebarOpen} 
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        onSelectChar={handleToggleChar}
        onImportChar={handleImportChar}
        onDeleteChar={handleDeleteChar}
        onImportWorldBook={handleImportWorldBook}
        onToggleWorldBook={handleToggleWorldBook}
        onUpdateWorldBookEntry={handleUpdateWorldBookEntry}
        onDeleteWorldBook={handleDeleteWorldBook}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onResetChat={handleReset}
      />

      <div className="flex-1 flex flex-col min-w-0 bg-[url('https://raw.githubusercontent.com/transparent-textures/patterns/master/cubes.png')]">
        <header className="h-14 flex items-center justify-between px-4 bg-gray-900/80 backdrop-blur-md border-b border-gray-800 md:hidden z-10">
           <span className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">Nebula</span>
           <div className="text-[10px] text-gray-400 border border-gray-700 rounded px-2">Gemini 3.0</div>
        </header>

        <ChatArea 
          messages={messages} 
          characters={characters}
          isStreaming={isStreaming} 
          backgroundUrl={characters.find(c => activeCharIds[0] === c.id)?.avatar} 
        />
        
        <InputArea 
          onSendMessage={handleSendMessage} 
          onGenerateImage={handleGenerateImage}
          onUpdateStyle={(s) => setSettings(prev => ({...prev, stylePrompt: s}))}
          currentStyle={settings.stylePrompt}
          disabled={isStreaming} 
        />
      </div>

      {isSettingsOpen && (
        <SettingsPanel 
          settings={settings}
          onUpdate={setSettings}
          stats={{
            totalCost: stats.totalCostEstimate,
            tokenCount: stats.outputTokens
          }}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
};

export default App;
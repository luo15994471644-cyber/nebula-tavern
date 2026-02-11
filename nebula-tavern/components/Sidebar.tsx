import React, { useRef, useState } from 'react';
import { Character, WorldBook } from '../types';
import { Button } from './Button';
import { importCharacter, importWorldBook } from '../utils/charImporter';
import { WorldBookModal } from './WorldBookModal';

interface SidebarProps {
  characters: Character[];
  activeCharIds: string[];
  worldBooks: WorldBook[];
  activeWorldBookIds: string[];
  isOpen: boolean;
  onToggle: () => void;
  onSelectChar: (id: string) => void;
  onImportChar: (char: Character) => void;
  onDeleteChar: (id: string) => void; // New prop
  onImportWorldBook: (wb: WorldBook) => void;
  onToggleWorldBook: (id: string) => void;
  onUpdateWorldBookEntry: (wbId: string, entryId: string, enabled: boolean) => void; // New prop
  onDeleteWorldBook: (id: string) => void; // New prop
  onOpenSettings: () => void;
  onResetChat: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    characters, activeCharIds, worldBooks, activeWorldBookIds, isOpen, onToggle, 
    onSelectChar, onImportChar, onDeleteChar,
    onImportWorldBook, onToggleWorldBook, onUpdateWorldBookEntry, onDeleteWorldBook,
    onOpenSettings, onResetChat 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wbInputRef = useRef<HTMLInputElement>(null);
  
  // FIX: Store ID instead of the object itself to prevent stale state in Modal
  const [editingWorldBookId, setEditingWorldBookId] = useState<string | null>(null);
  
  // Computed active world book ensures Modal always receives latest props from parent
  const editingWorldBook = worldBooks.find(wb => wb.id === editingWorldBookId) || null;

  const handleCharUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
        const file = e.target.files[0];
        e.target.value = ''; 
        const char = await importCharacter(file);
        if (char) onImportChar(char);
    }
  };

  const handleWbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.[0]) {
          const file = e.target.files[0];
          e.target.value = '';
          const wb = await importWorldBook(file);
          if (wb) onImportWorldBook(wb);
      }
  };

  return (
    <>
      <button 
        onClick={onToggle}
        className="fixed top-4 left-4 z-40 md:hidden bg-gray-900/90 text-purple-400 p-2 rounded-full shadow-lg border border-purple-900/50 backdrop-blur-sm"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className={`
        fixed inset-y-0 left-0 z-30 w-80 bg-[#0f111a] border-r border-gray-800/50 transform transition-transform duration-300 ease-out flex flex-col shadow-2xl
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
      `}>
        {/* Header */}
        <div className="p-5 border-b border-gray-800/50 flex items-center justify-between bg-gradient-to-r from-[#13151f] to-[#0f111a]">
            <div>
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 animate-gradient-x">Nebula</h1>
                <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em]">酒馆控制台</p>
            </div>
            <div className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]"></div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-6">
            {/* Characters Section */}
            <div>
                <div className="flex justify-between items-center mb-3 px-2">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">角色列表</h3>
                    <button 
                       onClick={() => fileInputRef.current?.click()}
                       className="group flex items-center gap-1 text-[10px] bg-gray-800/50 hover:bg-purple-900/30 border border-gray-700 hover:border-purple-500/50 px-2 py-1 rounded transition-all text-gray-400 hover:text-white"
                    >
                        <span>导入</span>
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    </button>
                    <input type="file" hidden ref={fileInputRef} accept=".json,.png" onChange={handleCharUpload} />
                </div>
                
                <div className="space-y-2">
                    {characters.map(char => {
                        const isActive = activeCharIds.includes(char.id);
                        return (
                            <div 
                                key={char.id}
                                className={`
                                   relative flex items-center gap-2 p-2 rounded-xl transition-all border overflow-hidden group
                                   ${isActive 
                                     ? 'bg-gradient-to-r from-purple-900/20 to-transparent border-purple-500/30' 
                                     : 'bg-gray-900/30 border-transparent hover:bg-gray-800 hover:border-gray-700'}
                                `}
                            >
                                {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-purple-500"></div>}
                                
                                <div 
                                    className="flex-1 flex items-center gap-3 cursor-pointer min-w-0"
                                    onClick={() => onSelectChar(char.id)}
                                >
                                    <div className={`w-10 h-10 rounded-full overflow-hidden border-2 flex-shrink-0 ${isActive ? 'border-purple-500 shadow-md' : 'border-gray-700 hover:border-gray-500'}`}>
                                        <img src={char.avatar} className="w-full h-full object-cover" alt={char.name} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className={`text-sm font-medium truncate ${isActive ? 'text-purple-100' : 'text-gray-400 hover:text-gray-200'}`}>
                                            {char.name}
                                        </div>
                                        <div className="text-[10px] text-gray-600 truncate">
                                            {char.description || "暂无描述"}
                                        </div>
                                    </div>
                                </div>

                                {/* Delete Button - Improved Logic and Style */}
                                <button 
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        // Double check with user
                                        if (window.confirm(`确定要删除角色 "${char.name}" 吗? 此操作无法撤销。`)) {
                                            onDeleteChar(char.id);
                                        }
                                    }}
                                    className="h-8 w-8 flex items-center justify-center text-gray-500 hover:text-red-400 hover:bg-red-900/30 rounded-lg transition-colors z-20 cursor-pointer opacity-50 group-hover:opacity-100"
                                    title="删除角色"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Worldbooks Section */}
            <div>
                <div className="flex justify-between items-center mb-3 px-2">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">世界书 / 预设</h3>
                    <button 
                       onClick={() => wbInputRef.current?.click()}
                       className="group flex items-center gap-1 text-[10px] bg-gray-800/50 hover:bg-purple-900/30 border border-gray-700 hover:border-purple-500/50 px-2 py-1 rounded transition-all text-gray-400 hover:text-white"
                    >
                        <span>导入</span>
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    </button>
                    <input type="file" hidden ref={wbInputRef} accept=".json,.txt" onChange={handleWbUpload} />
                </div>
                <div className="space-y-2">
                    {worldBooks.map(wb => {
                        const isActive = activeWorldBookIds.includes(wb.id);
                        return (
                          <div key={wb.id} className={`group relative text-xs p-2 rounded-lg border transition-all flex justify-between items-center ${isActive ? 'bg-purple-900/20 border-purple-500/30' : 'bg-gray-900/40 border-gray-800'}`}>
                              
                              <div className="flex items-center gap-3 overflow-hidden flex-1 cursor-pointer" onClick={() => setEditingWorldBookId(wb.id)}>
                                  <span className={`${isActive ? 'text-purple-400' : 'text-gray-600'}`}>📚</span>
                                  <div className="flex flex-col min-w-0">
                                      <span className={`truncate font-medium ${isActive ? 'text-gray-200' : 'text-gray-500'} group-hover:underline decoration-gray-600 underline-offset-2`}>{wb.name}</span>
                                      <span className="text-[9px] text-gray-600">{wb.entries.length} 条设定 (点击编辑)</span>
                                  </div>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                  {/* Toggle Switch */}
                                  <div 
                                    onClick={() => onToggleWorldBook(wb.id)}
                                    className={`w-8 h-4 flex items-center rounded-full p-0.5 cursor-pointer transition-colors ${isActive ? 'bg-purple-600' : 'bg-gray-700'}`}
                                    title={isActive ? "禁用此预设集" : "启用此预设集"}
                                  >
                                      <div className={`bg-white w-3 h-3 rounded-full shadow-md transform duration-300 ease-in-out ${isActive ? 'translate-x-4' : 'translate-x-0'}`}></div>
                                  </div>
                              </div>
                          </div>
                        );
                    })}
                    {worldBooks.length === 0 && (
                        <div className="text-[10px] text-gray-600 text-center py-4 border border-dashed border-gray-800 rounded-lg">
                            无世界书设定
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800/50 bg-[#0f111a] space-y-3">
          <Button variant="secondary" className="w-full justify-start gap-3 bg-gray-900 hover:bg-gray-800 border border-gray-800 hover:border-gray-600 text-gray-400 hover:text-white transition-all" onClick={onOpenSettings}>
             <span className="text-lg">⚙️</span> 设置
          </Button>
          <Button variant="danger" className="w-full justify-start gap-3 bg-red-900/20 hover:bg-red-900/40 border border-red-900/30 hover:border-red-500/50 text-red-400 hover:text-red-200 transition-all" onClick={onResetChat}>
             <span className="text-lg">↻</span> 重置会话
          </Button>
        </div>
      </div>

      {isOpen && (
        <div 
          className="fixed inset-0 z-20 bg-black/80 backdrop-blur-sm md:hidden animate-in fade-in"
          onClick={onToggle}
        />
      )}

      {/* WorldBook Modal */}
      {editingWorldBook && (
          <WorldBookModal 
            worldBook={editingWorldBook}
            onClose={() => setEditingWorldBookId(null)}
            onToggleEntry={(entryId, enabled) => onUpdateWorldBookEntry(editingWorldBook.id, entryId, enabled)}
            onDelete={() => {
                onDeleteWorldBook(editingWorldBook.id);
                setEditingWorldBookId(null);
            }}
          />
      )}
    </>
  );
};
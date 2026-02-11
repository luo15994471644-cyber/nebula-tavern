import React, { useState } from 'react';
import { WorldBook, WorldInfoEntry } from '../types';
import { Button } from './Button';

interface WorldBookModalProps {
  worldBook: WorldBook;
  onClose: () => void;
  onToggleEntry: (entryId: string, enabled: boolean) => void;
  onDelete: () => void;
}

export const WorldBookModal: React.FC<WorldBookModalProps> = ({ worldBook, onClose, onToggleEntry, onDelete }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredEntries = worldBook.entries.filter(e => 
    e.keys.some(k => k.toLowerCase().includes(searchTerm.toLowerCase())) || 
    e.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#13151f] w-full max-w-2xl rounded-2xl border border-gray-700 shadow-2xl flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-[#0f111a] rounded-t-2xl">
          <div>
            <h2 className="text-xl font-bold text-gray-100 flex items-center gap-2">
              📚 {worldBook.name}
            </h2>
            <p className="text-xs text-gray-500 mt-1">共 {worldBook.entries.length} 条设定</p>
          </div>
          <div className="flex gap-2">
             <Button variant="danger" size="sm" onClick={() => { if(confirm('确定删除此世界书吗？')) onDelete(); }}>
                删除预设
             </Button>
             <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors">
                &times;
             </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="p-4 border-b border-gray-800 bg-gray-900/50">
           <input 
              type="text" 
              placeholder="搜索关键词或内容..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-purple-500 transition-colors"
           />
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2 bg-[#0f111a]">
           {filteredEntries.map(entry => {
             const isGlobal = entry.isConstant || entry.keys.includes('*');
             return (
             <div 
                key={entry.id} 
                className={`border rounded-lg transition-all duration-200 ${entry.enabled ? 'bg-gray-900/60 border-gray-700' : 'bg-gray-900/30 border-gray-800 opacity-60'}`}
             >
                <div className="flex items-center justify-between p-3 gap-3">
                   {/* Left: Info */}
                   <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}>
                      <div className="flex flex-wrap gap-1 mb-1">
                         {isGlobal ? (
                            <span className="text-[10px] bg-pink-900/40 text-pink-300 px-1.5 py-0.5 rounded border border-pink-500/20 font-bold">
                               GLOBAL (常驻)
                            </span>
                         ) : (
                             entry.keys.map((k, i) => (
                               <span key={i} className="text-[10px] bg-purple-900/40 text-purple-300 px-1.5 py-0.5 rounded border border-purple-500/20">
                                 {k}
                               </span>
                             ))
                         )}
                      </div>
                      <div className="text-xs text-gray-400 truncate font-mono">
                         {entry.content}
                      </div>
                   </div>

                   {/* Right: Toggle */}
                   <button
                      onClick={(e) => {
                          e.stopPropagation(); // Critical to prevent expanding the row
                          onToggleEntry(entry.id, !entry.enabled);
                      }}
                      className={`
                        w-12 h-7 rounded-full p-1 cursor-pointer transition-colors shrink-0 
                        border focus:outline-none focus:ring-2 focus:ring-purple-500/50
                        ${entry.enabled ? 'bg-green-600 border-green-500' : 'bg-gray-800 border-gray-600'}
                      `}
                      title={entry.enabled ? "点击禁用" : "点击启用"}
                    >
                        <div className={`
                           bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-200 ease-in-out 
                           ${entry.enabled ? 'translate-x-5' : 'translate-x-0'}
                        `}></div>
                    </button>
                </div>

                {/* Expanded Content */}
                {expandedId === entry.id && (
                  <div className="px-3 pb-3 pt-0 animate-in slide-in-from-top-1">
                    <div className="p-2 bg-gray-950 rounded border border-gray-800 text-xs text-gray-300 whitespace-pre-wrap leading-relaxed font-mono">
                       {entry.content}
                    </div>
                  </div>
                )}
             </div>
           )})}
           {filteredEntries.length === 0 && (
              <div className="text-center py-10 text-gray-600 text-xs">没有找到匹配的条目</div>
           )}
        </div>

        <div className="p-4 border-t border-gray-800 bg-[#0f111a] rounded-b-2xl flex justify-end">
           <Button size="sm" onClick={onClose}>完成</Button>
        </div>
      </div>
    </div>
  );
};
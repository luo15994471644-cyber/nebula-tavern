import React, { useState, KeyboardEvent, useRef } from 'react';
import { Button } from './Button';
import { deriveStyle } from '../services/geminiService';

interface InputAreaProps {
  onSendMessage: (text: string) => void;
  onGenerateImage: () => void;
  onUpdateStyle: (style: string) => void;
  currentStyle: string;
  disabled: boolean;
}

export const InputArea: React.FC<InputAreaProps> = ({ onSendMessage, onGenerateImage, onUpdateStyle, currentStyle, disabled }) => {
  const [text, setText] = useState('');
  const [styleInput, setStyleInput] = useState('');
  const [showStyleTools, setShowStyleTools] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    if (text.trim() && !disabled) {
      onSendMessage(text);
      setText('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStyleDerive = async () => {
      if (!styleInput.trim()) return;
      const derived = await deriveStyle(styleInput);
      onUpdateStyle(derived);
      setStyleInput('');
      setShowStyleTools(false);
  };

  return (
    <div className="w-full flex-shrink-0 bg-gray-900/95 border-t border-gray-700/50 backdrop-blur-xl pb-safe">
      {/* Style Bar */}
      {showStyleTools && (
          <div className="bg-gray-800/80 p-3 border-b border-gray-700 flex gap-2 animate-in slide-in-from-bottom-2">
              <input 
                type="text" 
                value={styleInput}
                onChange={(e) => setStyleInput(e.target.value)}
                placeholder="输入风格关键词 (如: 黑暗, 莎士比亚, 傲娇)..."
                className="flex-1 bg-gray-900 border border-gray-600 rounded px-3 py-1 text-sm text-white focus:ring-1 focus:ring-purple-500 outline-none"
              />
              <Button size="sm" onClick={handleStyleDerive}>AI 推导 & 应用</Button>
          </div>
      )}

      {currentStyle && !showStyleTools && (
           <div className="px-4 py-1 bg-purple-900/20 text-purple-300 text-xs flex justify-between items-center border-b border-gray-800">
               <span className="truncate max-w-[80%]">当前文风: {currentStyle}</span>
               <button onClick={() => onUpdateStyle("")} className="hover:text-white">清除</button>
           </div>
      )}

      <div className="max-w-5xl mx-auto flex gap-3 items-end p-4">
        <div className="flex flex-col gap-2">
           <Button 
             variant="ghost" 
             size="sm" 
             title="文风设置"
             onClick={() => setShowStyleTools(!showStyleTools)}
             className={`h-10 w-10 !p-0 rounded-full border border-gray-700 ${showStyleTools ? 'bg-purple-900/50 text-white' : 'text-gray-400'}`}
           >
             ✒️
           </Button>
           <Button 
             variant="ghost" 
             size="sm" 
             title="生成场景图"
             disabled={disabled}
             onClick={onGenerateImage}
             className="h-10 w-10 !p-0 rounded-full border border-gray-700 text-gray-400 hover:text-white"
           >
             🎨
           </Button>
        </div>
        
        <div className="flex-1 relative rounded-2xl bg-gray-800/50 border border-gray-700/50 hover:border-gray-600 focus-within:ring-2 focus-within:ring-purple-500/50 focus-within:bg-gray-800 transition-all shadow-inner">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => {
                setText(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 150)}px`;
            }}
            onKeyDown={handleKeyDown}
            placeholder="发送消息..."
            rows={1}
            disabled={disabled}
            className="w-full bg-transparent text-gray-100 placeholder-gray-500 px-4 py-3 resize-none focus:outline-none max-h-[150px] overflow-y-auto"
          />
        </div>

        <Button 
          onClick={handleSend} 
          disabled={!text.trim() || disabled}
          className="h-12 w-12 !p-0 rounded-full flex items-center justify-center shrink-0 shadow-lg shadow-purple-900/20"
        >
          <svg className="w-5 h-5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </Button>
      </div>
    </div>
  );
};
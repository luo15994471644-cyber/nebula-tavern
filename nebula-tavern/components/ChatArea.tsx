import React, { useEffect, useRef } from 'react';
import { Message, Character } from '../types';
import ReactMarkdown from 'react-markdown';

interface ChatAreaProps {
  messages: Message[];
  isStreaming: boolean;
  backgroundUrl?: string;
  characters: Character[];
}

export const ChatArea: React.FC<ChatAreaProps> = ({ messages, isStreaming, backgroundUrl, characters }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const getChar = (id?: string) => characters.find(c => c.id === id) || characters[0];

  // Custom Markdown Components for Styling
  const MarkdownComponents = {
    p: ({children}: any) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
    em: ({children}: any) => <em className="text-gray-400 not-italic font-normal font-serif block my-1 pl-2 border-l-2 border-gray-600/30">{children}</em>,
    strong: ({children}: any) => <strong className="text-purple-200 font-bold">{children}</strong>,
    code: ({children}: any) => <code className="bg-black/30 px-1 py-0.5 rounded text-sm font-mono text-pink-300">{children}</code>,
    pre: ({children}: any) => <pre className="bg-[#0d1117] p-3 rounded-lg overflow-x-auto my-2 border border-gray-700/50 text-xs md:text-sm">{children}</pre>,
    blockquote: ({children}: any) => <blockquote className="border-l-4 border-purple-500/50 pl-4 py-1 my-2 bg-purple-900/10 italic text-gray-300">{children}</blockquote>,
    ul: ({children}: any) => <ul className="list-disc list-inside my-2 space-y-1">{children}</ul>,
    ol: ({children}: any) => <ol className="list-decimal list-inside my-2 space-y-1">{children}</ol>,
  };

  return (
    <div className="relative flex-1 flex flex-col w-full h-full overflow-hidden bg-[#0b0c15]">
      {backgroundUrl && (
        <div 
          className="absolute inset-0 z-0 opacity-30 bg-cover bg-center pointer-events-none transition-all duration-700 blur-[3px]"
          style={{ backgroundImage: `url(${backgroundUrl})` }}
        />
      )}
      
      {/* Vignette & Gradient Overlay */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-[#0b0c15]/80 via-transparent to-[#0b0c15]/90 pointer-events-none" />

      <div className="relative z-10 flex-1 overflow-y-auto p-4 md:p-6 space-y-6 custom-scrollbar scroll-smooth">
        {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const char = isUser ? null : getChar(msg.characterId);
            
            return (
              <div 
                key={msg.id} 
                className={`flex w-full gap-4 group animate-in slide-in-from-bottom-2 duration-500 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                <div className="flex-shrink-0 flex flex-col justify-end pb-2">
                    <div className={`w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden border-2 shadow-lg transition-transform hover:scale-105 ${isUser ? 'border-purple-500/50' : 'border-gray-500/50'}`}>
                        {isUser ? (
                            <div className="w-full h-full bg-gradient-to-br from-purple-700 to-indigo-900 flex items-center justify-center text-white font-bold text-sm">
                                ME
                            </div>
                        ) : (
                            <img src={char?.avatar} alt={char?.name} className="w-full h-full object-cover" />
                        )}
                    </div>
                </div>

                {/* Message Bubble */}
                <div 
                  className={`
                    relative max-w-[85%] md:max-w-[75%] px-5 py-4 shadow-xl backdrop-blur-md border
                    ${isUser 
                      ? 'bg-purple-900/40 border-purple-500/30 text-gray-100 rounded-2xl rounded-tr-sm mr-1' 
                      : 'bg-[#1a1b26]/80 border-gray-700/50 text-gray-200 rounded-2xl rounded-tl-sm ml-1'
                    }
                  `}
                >
                  {/* Name Tag (Model only) */}
                  {!isUser && (
                      <div className="flex justify-between items-center mb-1.5 pb-1 border-b border-gray-700/30">
                          <span className="text-xs font-bold text-purple-300 drop-shadow-sm tracking-wide">
                              {char?.name || 'Unknown'}
                          </span>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              {msg.audioUrl && (
                                <button onClick={() => new Audio(msg.audioUrl).play()} title="Play Audio" className="text-gray-400 hover:text-white">🔊</button>
                              )}
                          </div>
                      </div>
                  )}

                  {/* Content */}
                  <div className="text-sm md:text-[15px] font-sans tracking-wide">
                    <ReactMarkdown components={MarkdownComponents}>
                        {msg.content}
                    </ReactMarkdown>
                  </div>
                  
                  {/* Timestamp/Footer */}
                  <div className={`text-[10px] mt-1 opacity-40 flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                      {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </div>

                  {msg.imageUrl && (
                    <div className="mt-3 rounded-lg overflow-hidden border border-gray-600/50 shadow-lg">
                       <img src={msg.imageUrl} alt="Generated Scene" className="w-full h-auto object-cover hover:scale-[1.02] transition-transform duration-500" />
                    </div>
                  )}
                </div>
              </div>
            );
        })}
        
        {isStreaming && (
          <div className="flex justify-start w-full pl-16 animate-pulse">
             <div className="bg-gray-800/40 border border-gray-700/50 rounded-full px-4 py-2.5 backdrop-blur-sm">
                <div className="flex gap-1.5 h-4 items-center">
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-0"></div>
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-150"></div>
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-300"></div>
                </div>
             </div>
          </div>
        )}
        <div ref={bottomRef} className="h-4" />
      </div>
    </div>
  );
};
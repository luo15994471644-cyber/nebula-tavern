import React, { useState } from 'react';
import { AppSettings, ModelType } from '../types';
import { Button } from './Button';

interface SettingsPanelProps {
  settings: AppSettings;
  onUpdate: (newSettings: AppSettings) => void;
  stats: { totalCost: number; tokenCount: number };
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onUpdate, stats, onClose }) => {
  const [activeTab, setActiveTab] = useState<'connection' | 'generation'>('connection');

  const handleChange = (key: keyof AppSettings, value: any) => {
    onUpdate({ ...settings, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#13151f] w-full max-w-xl rounded-2xl border border-gray-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-[#0f111a]">
          <h2 className="text-xl font-bold text-white bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">
            酒馆设置
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors text-2xl">&times;</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-800 bg-[#0f111a]">
            <button 
                onClick={() => setActiveTab('connection')}
                className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'connection' ? 'border-purple-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
                API 连接
            </button>
            <button 
                onClick={() => setActiveTab('generation')}
                className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'generation' ? 'border-purple-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
                生成参数
            </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 custom-scrollbar flex-1 bg-[#13151f]">
          
          {activeTab === 'connection' && (
              <div className="space-y-6 animate-in slide-in-from-left-2 duration-300">
                   {/* Provider Select */}
                   <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-300">API 提供商</label>
                        <select 
                            value={settings.apiProvider}
                            onChange={(e) => handleChange('apiProvider', e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-purple-500 outline-none"
                        >
                            <option value="gemini">Google Gemini (官方)</option>
                            <option value="openai">OpenAI Compatible (ChatGPT, DeepSeek, Claude via OneAPI)</option>
                        </select>
                   </div>

                   {settings.apiProvider === 'gemini' ? (
                       <div className="space-y-4 p-4 bg-purple-900/10 border border-purple-500/20 rounded-xl">
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-purple-300">Gemini 模型</label>
                                <select 
                                    value={settings.geminiModel}
                                    onChange={(e) => handleChange('geminiModel', e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:ring-1 focus:ring-purple-500"
                                >
                                    <option value={ModelType.Flash}>Gemini 3.0 Flash (极速/免费)</option>
                                    <option value={ModelType.Pro}>Gemini 3.0 Pro (高智商)</option>
                                </select>
                            </div>
                            <p className="text-xs text-gray-500">Gemini Key 使用环境变量中预设的 Key。如需自托管更改 Key，请修改 .env。</p>
                       </div>
                   ) : (
                       <div className="space-y-4 p-4 bg-blue-900/10 border border-blue-500/20 rounded-xl">
                           <div className="space-y-2">
                                <label className="block text-sm font-medium text-blue-300">API Host / Base URL</label>
                                <input 
                                    type="text" 
                                    value={settings.openaiBaseUrl}
                                    onChange={(e) => handleChange('openaiBaseUrl', e.target.value)}
                                    placeholder="https://api.openai.com/v1"
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:ring-1 focus:ring-blue-500 font-mono text-sm"
                                />
                                <p className="text-[10px] text-gray-500">DeepSeek: https://api.deepseek.com | Ollama: http://localhost:11434/v1</p>
                           </div>
                           <div className="space-y-2">
                                <label className="block text-sm font-medium text-blue-300">API Key</label>
                                <input 
                                    type="password" 
                                    value={settings.openaiApiKey}
                                    onChange={(e) => handleChange('openaiApiKey', e.target.value)}
                                    placeholder="sk-..."
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:ring-1 focus:ring-blue-500 font-mono text-sm"
                                />
                           </div>
                           <div className="space-y-2">
                                <label className="block text-sm font-medium text-blue-300">模型名称 (Model ID)</label>
                                <input 
                                    type="text" 
                                    value={settings.openaiModel}
                                    onChange={(e) => handleChange('openaiModel', e.target.value)}
                                    placeholder="gpt-4o, deepseek-chat, claude-3-5..."
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:ring-1 focus:ring-blue-500 font-mono text-sm"
                                />
                           </div>
                       </div>
                   )}
              </div>
          )}

          {activeTab === 'generation' && (
              <div className="space-y-8 animate-in slide-in-from-right-2 duration-300">
                {/* Stats */}
                <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 flex justify-between items-center">
                    <div>
                        <p className="text-xs text-gray-500 uppercase">Session Tokens</p>
                        <p className="text-xl font-mono text-purple-400 font-bold">{stats.tokenCount.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-gray-500 uppercase">Est. Cost</p>
                        <p className="text-xl font-mono text-green-400 font-bold">${stats.totalCost.toFixed(5)}</p>
                    </div>
                </div>

                {/* Sliders */}
                <div className="space-y-6">
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <label className="text-sm font-medium text-gray-300">温度 (Temperature)</label>
                            <span className="text-xs font-mono text-purple-400">{settings.temperature}</span>
                        </div>
                        <input 
                        type="range" min="0" max="2" step="0.1"
                        value={settings.temperature}
                        onChange={(e) => handleChange('temperature', parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                        />
                        <p className="text-[10px] text-gray-500">越高越有创造力，越低越逻辑严谨。</p>
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <label className="text-sm font-medium text-gray-300">上下文限制 (Messages)</label>
                            <span className="text-xs font-mono text-purple-400">{settings.contextLimit}</span>
                        </div>
                        <input 
                        type="range" min="4" max="100" step="2"
                        value={settings.contextLimit}
                        onChange={(e) => handleChange('contextLimit', parseInt(e.target.value))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                        />
                    </div>
                    
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <label className="text-sm font-medium text-gray-300">最大回复长度 (Tokens)</label>
                            <span className="text-xs font-mono text-purple-400">{settings.maxOutputTokens}</span>
                        </div>
                        <input 
                        type="range" min="256" max="8192" step="256"
                        value={settings.maxOutputTokens}
                        onChange={(e) => handleChange('maxOutputTokens', parseInt(e.target.value))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                        />
                    </div>
                </div>

                {/* Thinking (Only for Gemini) */}
                {settings.apiProvider === 'gemini' && (
                    <div className="space-y-4 pt-4 border-t border-gray-800">
                        <div className="flex items-center justify-between">
                            <div>
                                <label className="text-sm font-medium text-gray-200 block">思维链 (Thinking)</label>
                                <span className="text-xs text-gray-500">仅限 Gemini 2.5/3.0 模型</span>
                            </div>
                            <div className="relative inline-block w-10 h-5 rounded-full cursor-pointer">
                                <input 
                                type="checkbox" 
                                checked={settings.enableThinking}
                                onChange={(e) => handleChange('enableThinking', e.target.checked)}
                                className="absolute w-full h-full opacity-0 cursor-pointer z-10"
                                />
                                <div className={`block w-full h-full rounded-full transition-colors ${settings.enableThinking ? 'bg-purple-600' : 'bg-gray-700'}`}></div>
                                <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${settings.enableThinking ? 'transform translate-x-5' : ''}`}></div>
                            </div>
                        </div>
                        {settings.enableThinking && (
                            <div className="bg-gray-800/50 p-3 rounded-lg">
                                <div className="flex justify-between text-xs text-gray-400 mb-2">
                                    <span>Budget: {settings.thinkingBudget}</span>
                                </div>
                                <input 
                                    type="range" min="1024" max="8192" step="1024"
                                    value={settings.thinkingBudget}
                                    onChange={(e) => handleChange('thinkingBudget', parseInt(e.target.value))}
                                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                                />
                            </div>
                        )}
                    </div>
                )}

                {/* TTS Toggle */}
                <div className="flex items-center justify-between pt-2">
                    <div>
                        <label className="text-sm font-medium text-gray-200 block">TTS 自动朗读</label>
                    </div>
                    <div className="relative inline-block w-10 h-5 rounded-full cursor-pointer">
                        <input 
                        type="checkbox" 
                        checked={settings.enableTTS}
                        onChange={(e) => handleChange('enableTTS', e.target.checked)}
                        className="absolute w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className={`block w-full h-full rounded-full transition-colors ${settings.enableTTS ? 'bg-green-600' : 'bg-gray-700'}`}></div>
                        <div className={`absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform ${settings.enableTTS ? 'transform translate-x-5' : ''}`}></div>
                    </div>
                </div>
              </div>
          )}

        </div>

        <div className="p-5 border-t border-gray-800 bg-[#0f111a] flex justify-end">
          <Button onClick={onClose} className="w-full md:w-auto">保存并关闭</Button>
        </div>
      </div>
    </div>
  );
};
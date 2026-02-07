
import { useState, useRef, useEffect } from 'react';
import { BaseNode, Position } from './BaseNode';
import { VariableSelector } from '../components/VariableSelector';
import { useStore } from '../store';

export const LLMNode = ({ id, data }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);

  const [model, setModel] = useState(data?.model || 'gpt-4');
  const [temperature, setTemperature] = useState(data?.temperature || '0.7');
  const [maxTokens, setMaxTokens] = useState(data?.maxTokens || '1000');
  const [systemPrompt, setSystemPrompt] = useState(data?.systemPrompt || '');
  const [userPrompt, setUserPrompt] = useState(data?.userPrompt || '');

  useEffect(() => { updateNodeField(id, 'model', model); }, [id, model, updateNodeField]);
  useEffect(() => { updateNodeField(id, 'temperature', temperature); }, [id, temperature, updateNodeField]);
  useEffect(() => { updateNodeField(id, 'maxTokens', maxTokens); }, [id, maxTokens, updateNodeField]);
  useEffect(() => { updateNodeField(id, 'systemPrompt', systemPrompt); }, [id, systemPrompt, updateNodeField]);
  useEffect(() => { updateNodeField(id, 'userPrompt', userPrompt); }, [id, userPrompt, updateNodeField]);

  const userPromptTextareaRef = useRef(null);
  const themeMode = useStore((state) => state.themeMode);
  const isDark = themeMode === 'dark';

  const textColor = isDark ? 'text-slate-200' : 'text-slate-700';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputBg = isDark ? 'bg-slate-950' : 'bg-slate-50';
  const inputBgFocus = isDark ? 'focus:bg-slate-900' : 'focus:bg-white';
  const inputBorder = isDark ? 'border-slate-700' : 'border-slate-200';
  const inputText = isDark ? 'text-slate-200' : 'text-slate-900';
  const inputPlaceholder = isDark ? 'placeholder:text-slate-600' : 'placeholder:text-slate-400';
  const sectionBg = isDark ? 'bg-slate-950' : 'bg-slate-50';
  const badgeBg = isDark ? 'bg-indigo-900 text-indigo-200' : 'bg-indigo-50 text-indigo-700';

  const icon = (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>
  );

  const body = (
    <div className="flex flex-col gap-4">
      <label className={`flex flex-col gap-1 text-xs font-semibold ${textColor}`}>
        <div className="flex items-center justify-between">
          <span>Model</span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[10px] font-semibold ${badgeBg}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            Provider
          </span>
        </div>
        <div className="relative">
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className={`w-full rounded-lg border ${inputBorder} ${inputBg} px-3 py-2 text-sm ${inputText} outline-none transition ${inputBgFocus} ${isDark ? 'focus:border-indigo-600 focus:ring-indigo-800' : 'focus:border-indigo-400 focus:ring-indigo-100'} focus:ring-2`}
          >
            <option value="gpt-4">GPT-4</option>
            <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
            <option value="gpt-4-turbo">GPT-4 Turbo</option>
            <option value="claude-3-opus">Claude 3 Opus</option>
            <option value="claude-3-sonnet">Claude 3 Sonnet</option>
          </select>
          <span className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            ▾
          </span>
        </div>
      </label>

      <div className={`rounded-xl border ${inputBorder} ${sectionBg} px-3 py-2.5 flex flex-col gap-3`}>
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold ${textColor}`}>Generation settings</span>
          <span className={`text-[10px] ${textSecondary}`}>Control creativity and length</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className={`flex flex-col gap-1 text-[11px] font-semibold ${textColor}`}>
            <span>Temperature</span>
            <input
              type="number"
              min="0"
              max="1"
              step="0.1"
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              placeholder="0.7"
              className={`w-full rounded-lg border ${inputBorder} ${inputBg} px-3 py-1.5 text-xs ${inputText} outline-none ${inputPlaceholder} transition ${isDark ? 'focus:border-indigo-600 focus:ring-indigo-800' : 'focus:border-indigo-400 focus:ring-indigo-100'} focus:ring-2`}
            />
          </label>
          <label className={`flex flex-col gap-1 text-[11px] font-semibold ${textColor}`}>
            <span>Max tokens</span>
            <input
              type="number"
              min="1"
              value={maxTokens}
              onChange={(e) => setMaxTokens(e.target.value)}
              placeholder="1000"
              className={`w-full rounded-lg border ${inputBorder} ${inputBg} px-3 py-1.5 text-xs ${inputText} outline-none ${inputPlaceholder} transition ${isDark ? 'focus:border-indigo-600 focus:ring-indigo-800' : 'focus:border-indigo-400 focus:ring-indigo-100'} focus:ring-2`}
            />
          </label>
        </div>
      </div>

      <label className={`flex flex-col gap-1 text-xs font-semibold ${textColor}`}>
        <div className="flex items-center justify-between">
          <span>System prompt</span>
          <span className={`text-[10px] ${textSecondary}`}>Guide behavior</span>
        </div>
        <textarea
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="You are a helpful assistant..."
          rows={2}
          className={`w-full rounded-lg border ${inputBorder} ${inputBg} px-3 py-2 text-sm ${inputText} outline-none ${inputPlaceholder} transition ${inputBgFocus} ${isDark ? 'focus:border-indigo-600 focus:ring-indigo-800' : 'focus:border-indigo-400 focus:ring-indigo-100'} focus:ring-2 resize-none`}
        />
      </label>

      <label className={`flex flex-col gap-1 text-xs font-semibold ${textColor}`}>
        <div className="flex items-center justify-between">
          <span>User prompt</span>
          <span className={`text-[10px] ${textSecondary}`}>Template</span>
        </div>
        <VariableSelector
          value={userPrompt}
          onChange={setUserPrompt}
          textareaRef={userPromptTextareaRef}
          currentNodeId={id}
          mode="input"
        />
      </label>
    </div>
  );

  return (
    <BaseNode
      id={id}
      title="LLM"
      subtitle="Generate text using large language models."
      icon={icon}
      body={body}
      handles={[
        {
          idSuffix: 'system',
          type: 'target',
          position: Position.Left,
          style: { top: '30%' },
        },
        {
          idSuffix: 'prompt',
          type: 'target',
          position: Position.Left,
          style: { top: '50%' },
        },
        {
          idSuffix: 'response',
          type: 'source',
          position: Position.Right,
          style: { top: '40%' },
        },
      ]}
    />
  );
};


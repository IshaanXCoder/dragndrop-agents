
import { useState, useMemo, useRef, useEffect } from 'react';
import { BaseNode, Position } from './BaseNode';
import { useStore } from '../store';
import { VariableSelector } from '../components/VariableSelector';

export const OutputNode = ({ id, data }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);

  const [currName, setCurrName] = useState(
    data?.outputName || id.replace('customOutput-', 'output_')
  );
  const [outputType, setOutputType] = useState(data?.outputType || 'Text');
  const [outputValue, setOutputValue] = useState(data?.outputValue || '');
  const outputTextareaRef = useRef(null);

  useEffect(() => { updateNodeField(id, 'outputName', currName); }, [id, currName, updateNodeField]);
  useEffect(() => { updateNodeField(id, 'outputType', outputType); }, [id, outputType, updateNodeField]);
  useEffect(() => { updateNodeField(id, 'outputValue', outputValue); }, [id, outputValue, updateNodeField]);

  const edges = useStore((state) => state.edges);
  const nodes = useStore((state) => state.nodes);
  const themeMode = useStore((state) => state.themeMode);
  const isDark = themeMode === 'dark';

  const textColor = isDark ? 'text-slate-200' : 'text-slate-700';
  const inputBg = isDark ? 'bg-slate-950' : 'bg-slate-50';
  const inputBgFocus = isDark ? 'focus:bg-slate-900' : 'focus:bg-white';
  const inputBorder = isDark ? 'border-slate-700' : 'border-slate-200';
  const inputText = isDark ? 'text-slate-200' : 'text-slate-900';
  const inputPlaceholder = isDark ? 'placeholder:text-slate-600' : 'placeholder:text-slate-400';
  const badgeBg = isDark ? 'bg-indigo-900 text-indigo-200' : 'bg-indigo-100 text-indigo-700';

  const connectedToLLM = useMemo(() => {
    const incomingEdges = edges.filter(edge => {
      return edge.target === `${id}-value` || edge.target === id;
    });

    if (incomingEdges.length === 0) return false;

    return incomingEdges.some(edge => {
      const sourceNode = nodes.find(n => {
        return edge.source === n.id || edge.source?.startsWith(n.id);
      });
      return sourceNode?.type === 'llm';
    });
  }, [edges, nodes, id]);

  const nodeStatus = useMemo(() => {
    if (!connectedToLLM) {
      return 'error';
    }
    return 'success'; // Will show green border
  }, [connectedToLLM]);

  const statusMessage = useMemo(() => {
    if (!connectedToLLM) {
      return 'Connect to an LLM node to enable output';
    }
    return undefined;
  }, [connectedToLLM]);

  const hasError = useMemo(() => !outputValue.trim(), [outputValue]);

  const renderField = ({ label, type = 'text', value, onChange, options }) => {
    if (type === 'select') {
      return (
        <label className={`flex flex-col gap-1 text-xs font-semibold ${textColor}`}>
          <div className="flex items-center justify-between">
            <span>{label}</span>
            <span className={`rounded-full px-2 py-[2px] text-[10px] font-semibold ${badgeBg}`}>
              Dropdown
            </span>
          </div>
          <div className="relative">
            <select
              value={value}
              onChange={onChange}
              className={`w-full rounded-lg border ${inputBorder} ${inputBg} px-3 py-2 text-sm ${inputText} outline-none transition ${inputBgFocus} ${isDark ? 'focus:border-indigo-600 focus:ring-indigo-800' : 'focus:border-indigo-400 focus:ring-indigo-100'} focus:ring-2`}
            >
              {options?.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              ▾
            </span>
          </div>
        </label>
      );
    }

    return (
      <label className={`flex flex-col gap-1 text-xs font-semibold ${textColor}`}>
        <div className="flex items-center gap-1">
          <span>{label}</span>
          {label === 'Output' && <span className="text-red-500">*</span>}
        </div>
        <input
          type="text"
          value={value}
          onChange={onChange}
          className={`w-full rounded-lg border ${inputBg} ${inputBorder} px-3 py-2 text-sm ${inputText} outline-none ${inputPlaceholder} transition ${inputBgFocus} focus:ring-2 ${hasError
            ? isDark ? 'border-red-600 focus:ring-red-900' : 'border-red-300 focus:ring-red-200'
            : isDark ? 'focus:border-indigo-600 focus:ring-indigo-800' : 'focus:border-indigo-400 focus:ring-indigo-100'
            }`}
          placeholder={`Type "{{ }}" to utilize variables`}
        />
      </label>
    );
  };

  return (
    <BaseNode
      id={id}
      title="Output"
      subtitle="Output data of different types from your workflow."
      icon={<span className="text-lg">⤵</span>}
      status={nodeStatus}
      statusMessage={statusMessage}
      body={
        <div className="flex flex-col gap-3">
          {renderField({
            label: 'Name',
            value: currName,
            onChange: (e) => setCurrName(e.target.value),
          })}
          {renderField({
            label: 'Type',
            type: 'select',
            value: outputType,
            onChange: (e) => setOutputType(e.target.value),
            options: ['Text', 'Image'],
          })}
          {}
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
            <div className="flex items-center gap-1">
              <span>Output</span>
              <span className="text-red-500">*</span>
            </div>
            <VariableSelector
              value={outputValue}
              onChange={setOutputValue}
              textareaRef={outputTextareaRef}
              mode="llm"
              currentNodeId={id}
            />
          </label>
        </div>
      }
      handles={[
        {
          idSuffix: 'value',
          type: 'target',
          position: Position.Left,
        },
      ]}
    />
  );
};


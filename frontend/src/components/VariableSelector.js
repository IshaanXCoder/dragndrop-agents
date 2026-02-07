
import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';

const OUTPUT_FORMATS = {
  customInput: [
    { value: 'text', label: 'Text', description: 'The inputted text' },
    { value: 'file', label: 'File', description: 'The inputted file' },
  ],
  text: [
    { value: 'text', label: 'Text', description: 'The text content' },
    { value: 'output', label: 'Output', description: 'The text output' },
  ],
  llm: [
    { value: 'response', label: 'Response', description: 'The LLM response' },
    { value: 'text', label: 'Text', description: 'The generated text' },
  ],
  customOutput: [
    { value: 'output', label: 'Output', description: 'The output value' },
    { value: 'text', label: 'Text', description: 'The output text' },
  ],
  default: [
    { value: 'text', label: 'Text', description: 'The node output' },
    { value: 'file', label: 'File', description: 'The node file' },
  ],
};

export const VariableSelector = ({ value, onChange, textareaRef, mode = 'input', currentNodeId = null }) => {
  const nodes = useStore((state) => state.nodes);
  const createEdge = useStore((state) => state.createEdge);
  const themeMode = useStore((state) => state.themeMode);
  const isDark = themeMode === 'dark';
  
  const inputBg = isDark ? 'bg-slate-950' : 'bg-slate-50';
  const inputBgFocus = isDark ? 'focus-within:bg-slate-900' : 'focus-within:bg-white';
  const inputBorder = isDark ? 'border-slate-700' : 'border-slate-200';
  const inputBorderFocus = isDark ? 'focus-within:border-indigo-600' : 'focus-within:border-indigo-400';
  const inputText = isDark ? 'text-slate-200' : 'text-slate-900';
  const placeholderText = isDark ? 'text-slate-600' : 'text-slate-400';
  const popoverBg = isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200';
  const popoverText = isDark ? 'text-slate-200' : 'text-slate-900';
  const popoverTextSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const hoverBg = isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-50';
  const [showPopover, setShowPopover] = useState(false);
  const [step, setStep] = useState(1); // 1 = select node, 2 = select output
  const [selectedNode, setSelectedNode] = useState(null);
  const [cursorPos, setCursorPos] = useState(0);
  const popoverRef = useRef(null);

  const availableNodes = nodes.filter((node) => {
    const nodeType = node.type || '';

    if (mode === 'llm') {
      return nodeType === 'llm';
    }

    return nodeType !== 'llm' && (nodeType.includes('input') || nodeType === 'customInput');
  });

  const getOutputFormats = (nodeType) => {
    return OUTPUT_FORMATS[nodeType] || OUTPUT_FORMATS.default;
  };

  const handleInput = (e) => {
    const text = e.target.value;
    const pos = e.target.selectionStart;
    onChange(text);

    if (text.substring(Math.max(0, pos - 2), pos) === '{{') {
      setCursorPos(pos);
      setStep(1);
      setSelectedNode(null);
      setShowPopover(true);
    } else {
      setShowPopover(false);
    }
  };

  const handleNodeSelect = (node) => {
    setSelectedNode(node);
    setStep(2);
  };

  const handleOutputSelect = (outputFormat) => {
    if (!selectedNode) return;

    const variable = `{{${selectedNode.id}.${outputFormat.value}}}`;
    const text = value;
    const before = text.substring(0, cursorPos - 2);
    const after = text.substring(cursorPos);
    const newText = before + variable + after;

    onChange(newText);
    setShowPopover(false);
    setStep(1);
    setSelectedNode(null);

    if (currentNodeId && selectedNode.id !== currentNodeId) {
      let sourceHandle = null;
      let targetHandle = null;
      
      if (mode === 'input') {
        sourceHandle = 'value';
        targetHandle = 'prompt';
      } else if (mode === 'llm') {
        sourceHandle = 'response';
        targetHandle = 'value';
      }
      
      createEdge(
        selectedNode.id, 
        currentNodeId,
        sourceHandle ? `${selectedNode.id}-${sourceHandle}` : null,
        targetHandle ? `${currentNodeId}-${targetHandle}` : null
      );
    }

    setTimeout(() => {
      if (textareaRef?.current) {
        const newPos = cursorPos - 2 + variable.length;
        textareaRef.current.setSelectionRange(newPos, newPos);
        textareaRef.current.focus();
      }
    }, 0);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        if (!textareaRef?.current?.contains(event.target)) {
          setShowPopover(false);
          setStep(1);
          setSelectedNode(null);
        }
      }
    };

    if (showPopover) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showPopover, textareaRef]);

  const parseVariables = (text) => {
    const parts = [];
    const regex = /\{\{([^}]+)\}\}/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: text.substring(lastIndex, match.index) });
      }
      parts.push({ type: 'variable', content: match[0], variable: match[1] });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parts.push({ type: 'text', content: text.substring(lastIndex) });
    }

    return parts.length > 0 ? parts : [{ type: 'text', content: text }];
  };

  const parts = parseVariables(value);

  const handleRemoveVariable = (variableText) => {
    const newText = value.replace(variableText, '');
    onChange(newText);
    if (textareaRef?.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <div className="relative">
      {}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleInput}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setShowPopover(false);
            setStep(1);
            setSelectedNode(null);
          }
          if (e.key === 'Backspace') {
            const pos = e.target.selectionStart;
            const text = value;
            const before = text.substring(0, pos);
            const after = text.substring(pos);
            const match = before.match(/\{\{[^}]+\}\}$/);
            if (match && match.index !== undefined) {
              e.preventDefault();
              const newText = text.substring(0, match.index) + after;
              onChange(newText);
              setTimeout(() => {
                if (textareaRef?.current) {
                  textareaRef.current.setSelectionRange(match.index, match.index);
                }
              }, 0);
            }
          }
        }}
        placeholder=""
        rows={3}
        className="absolute inset-0 w-full h-full opacity-0 z-10 resize-none"
        style={{ fontFamily: 'inherit', fontSize: 'inherit', padding: 'inherit' }}
      />
      
      {}
      <div
        className={`w-full rounded-lg border ${inputBorder} ${inputBg} px-3 py-2 text-sm ${inputText} min-h-[72px] transition ${inputBgFocus} ${inputBorderFocus} focus-within:ring-2 ${isDark ? 'focus-within:ring-indigo-800' : 'focus-within:ring-indigo-100'}`}
        onClick={() => textareaRef?.current?.focus()}
      >
        {value === '' ? (
          <div className={`${placeholderText} text-sm`}>Ask a question or type {'{'} {'{'} to add variables</div>
        ) : (
          <div className="whitespace-pre-wrap break-words">
            {parts.map((part, idx) => {
              if (part.type === 'variable') {
                const [nodeId, output] = part.variable.split('.');
                return (
                  <span
                    key={idx}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      isDark ? 'bg-pink-900 text-pink-200' : 'bg-pink-100 text-pink-700'
                    }`}
                  >
                    {nodeId}.{output}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRemoveVariable(part.content);
                      }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      className={`rounded-full w-3 h-3 flex items-center justify-center leading-none ${
                        isDark ? 'hover:bg-pink-800 text-pink-200' : 'hover:bg-pink-200 text-pink-700'
                      }`}
                      title="Remove variable"
                    >
                      ×
                    </button>
                  </span>
                );
              }
              return <span key={idx}>{part.content}</span>;
            })}
          </div>
        )}
      </div>

      {}
      {showPopover && (
        <div
          ref={popoverRef}
          className={`absolute z-50 mt-1 w-80 rounded-xl border shadow-xl ${popoverBg}`}
          style={{ top: '100%', left: 0 }}
        >
          <div className={`flex items-center gap-2 border-b px-4 py-2.5 ${isDark ? 'border-slate-700' : 'border-indigo-200'}`}>
            <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
              step === 1 
                ? isDark ? 'bg-indigo-600 text-white' : 'bg-indigo-600 text-white'
                : isDark ? 'bg-slate-700 text-slate-400' : 'bg-slate-200 text-slate-600'
            }`}>
              1
            </div>
            <span className={`text-xs font-medium ${step === 1 ? popoverText : popoverTextSecondary}`}>
              Select Node
            </span>
            <div className="flex-1" />
            <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
              step === 2 
                ? isDark ? 'bg-blue-600 text-white' : 'bg-blue-600 text-white'
                : isDark ? 'bg-slate-700 text-slate-400' : 'bg-slate-200 text-slate-600'
            }`}>
              2
            </div>
            <span className={`text-xs font-medium ${step === 2 ? popoverText : popoverTextSecondary}`}>
              Select Output
            </span>
          </div>

          {}
          <div className="p-2 max-h-64 overflow-y-auto">
            {step === 1 ? (
              <div className="flex flex-col gap-1">
                {availableNodes.length === 0 ? (
                  <div className={`text-xs px-3 py-2 text-center ${popoverTextSecondary}`}>
                    No input nodes available
                  </div>
                ) : (
                  availableNodes.map((node) => {
                    const getNodeDisplayName = (node) => {
                      if (node.type === 'customInput') {
                        return node.data?.inputName || node.id.replace('customInput-', 'input_');
                      }
                      if (node.type === 'customOutput') {
                        return node.data?.outputName || node.id.replace('customOutput-', 'output_');
                      }
                      if (node.type === 'text') {
                        return node.id.replace('text-', 'text_');
                      }
                      return node.id;
                    };
                    
                    const displayName = getNodeDisplayName(node);
                    const nodeTypeLabel = node.type === 'customInput' ? 'Input' : 
                                         node.type === 'text' ? 'Text' :
                                         node.type === 'customOutput' ? 'Output' :
                                         node.type === 'llm' ? 'LLM' :
                                         node.type === 'delay' ? 'Delay' :
                                         node.type === 'http' ? 'HTTP' :
                                         node.type === 'math' ? 'Math' :
                                         node.type === 'branch' ? 'Branch' :
                                         node.type === 'template' ? 'Template' : 'Node';
                    
                    return (
                      <button
                        key={node.id}
                        onClick={() => handleNodeSelect(node)}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition text-left ${hoverBg}`}
                      >
                        <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
                          isDark ? 'bg-indigo-900' : 'bg-indigo-100'
                        }`}>
                          <svg className={`w-4 h-4 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <div className={`text-sm font-medium ${popoverText}`}>{displayName}</div>
                          <div className={`text-xs ${popoverTextSecondary}`}>{nodeTypeLabel}</div>
                        </div>
                        <button className={`px-3 py-1 rounded-full text-white text-xs font-semibold ${
                          isDark ? 'bg-indigo-700 hover:bg-indigo-600' : 'bg-indigo-600 hover:bg-indigo-700'
                        }`}>
                          {nodeTypeLabel}
                        </button>
                      </button>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {selectedNode && getOutputFormats(selectedNode.type).map((format) => (
                  <button
                    key={format.value}
                    onClick={() => handleOutputSelect(format)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg transition text-left ${hoverBg}`}
                  >
                    <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
                      isDark ? 'bg-indigo-900' : 'bg-indigo-100'
                    }`}>
                      <svg className={`w-4 h-4 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className={`text-sm font-semibold ${popoverText}`}>{format.label}</div>
                      <div className={`text-xs ${popoverTextSecondary}`}>{format.description}</div>
                    </div>
                    <button className={`px-3 py-1 rounded-full text-white text-xs font-semibold ${
                      isDark ? 'bg-blue-700 hover:bg-blue-600' : 'bg-blue-600 hover:bg-blue-700'
                    }`}>
                      {format.label}
                    </button>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};


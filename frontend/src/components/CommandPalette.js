
import { useState, useEffect, useRef } from 'react';
import { useStore } from '../store';

const basicNodes = [
  { type: 'customInput', label: 'Input' },
  { type: 'text', label: 'Text' },
  { type: 'llm', label: 'LLM' },
  { type: 'customOutput', label: 'Output' },
];

const customNodes = [
  { type: 'delay', label: 'Delay' },
  { type: 'http', label: 'HTTP' },
  { type: 'math', label: 'Math' },
  { type: 'branch', label: 'Branch' },
  { type: 'template', label: 'Template' },
];

const allNodes = [...basicNodes, ...customNodes];

export const CommandPalette = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const addNodeAtCenter = useStore((state) => state.addNodeAtCenter);

  const filteredNodes = allNodes.filter((node) =>
    node.label.toLowerCase().includes(query.toLowerCase()) ||
    node.type.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === '/' && !isOpen && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        setIsOpen(true);
        setQuery('');
        setSelectedIndex(0);
      }

      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        setQuery('');
        setSelectedIndex(0);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isOpen]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredNodes.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredNodes.length) % filteredNodes.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredNodes[selectedIndex]) {
        handleNodeSelect(filteredNodes[selectedIndex]);
      }
    }
  };

  const handleNodeSelect = (node) => {
    addNodeAtCenter(node.type);
    setIsOpen(false);
    setQuery('');
    setSelectedIndex(0);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setIsOpen(false);
          setQuery('');
        }
      }}
    >
      <div className="w-full max-w-2xl mx-4">
        <div className="bg-white rounded-lg shadow-2xl border border-gray-200 overflow-hidden">
          {}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search nodes..."
              className="flex-1 text-sm outline-none placeholder:text-gray-400"
            />
            <kbd className="px-2 py-1 text-xs font-semibold text-gray-500 bg-gray-100 border border-gray-200 rounded">Esc</kbd>
          </div>

          {}
          <div className="max-h-96 overflow-y-auto">
            {filteredNodes.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-gray-500">
                No nodes found matching "{query}"
              </div>
            ) : (
              <div className="py-2">
                {filteredNodes.map((node, index) => (
                  <button
                    key={node.type}
                    onClick={() => handleNodeSelect(node)}
                    className={`w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50 transition ${
                      index === selectedIndex ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">{node.label}</div>
                      <div className="text-xs text-gray-500">{node.type}</div>
                    </div>
                    {index === selectedIndex && (
                      <kbd className="px-2 py-1 text-xs font-semibold text-gray-500 bg-white border border-gray-200 rounded">
                        Enter
                      </kbd>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};


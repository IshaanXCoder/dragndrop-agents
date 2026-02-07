
import { useMemo, useState, useRef, useEffect } from 'react';
import { DraggableNode } from './draggableNode';
import { useStore } from './store';
import { ExecutionPanel } from './components/ExecutionPanel';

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

const tabs = [
  { key: 'basic', label: 'Basic', nodes: basicNodes },
  { key: 'custom', label: 'Custom', nodes: customNodes },
];

const lightModeColors = ['#ffffff', '#f8f9fa', '#f5faff', '#fffce8', '#fdf8f6'];
const darkModeColors = ['#020617', '#0b1120', '#111827', '#1f2937', '#374151'];

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export const PipelineToolbar = () => {
  const [activeTab, setActiveTab] = useState('basic');
  const [query, setQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [workflowMenuOpen, setWorkflowMenuOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [workflowName, setWorkflowName] = useState('');
  const settingsRef = useRef(null);
  const workflowMenuRef = useRef(null);

  const themeMode = useStore((s) => s.themeMode);
  const setThemeMode = useStore((s) => s.setThemeMode);
  const canvasBackground = useStore((s) => s.canvasBackground);
  const setCanvasBackground = useStore((s) => s.setCanvasBackground);
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const executeWorkflow = useStore((s) => s.executeWorkflow);
  const executionStatus = useStore((s) => s.executionStatus);
  const executionPanelOpen = useStore((s) => s.executionPanelOpen);
  const setExecutionPanelOpen = useStore((s) => s.setExecutionPanelOpen);
  const saveWorkflow = useStore((s) => s.saveWorkflow);
  const loadWorkflow = useStore((s) => s.loadWorkflow);
  const listWorkflows = useStore((s) => s.listWorkflows);
  const savedWorkflows = useStore((s) => s.savedWorkflows);
  const clearWorkflow = useStore((s) => s.clearWorkflow);
  const currentWorkflowName = useStore((s) => s.currentWorkflowName);

  const [isLoading, setIsLoading] = useState(false);

  const availableColors = themeMode === 'dark' ? darkModeColors : lightModeColors;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target)) {
        setSettingsOpen(false);
      }
      if (workflowMenuRef.current && !workflowMenuRef.current.contains(event.target)) {
        setWorkflowMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (loadModalOpen) {
      listWorkflows();
    }
  }, [loadModalOpen, listWorkflows]);

  const handleRunWorkflow = async () => {
    try {
      setIsLoading(true);

      const result = await executeWorkflow({});

      if (result.success) {
        console.log('Workflow executed successfully:', result);
      } else {
        console.error('Workflow execution failed:', result.error);
      }
    } catch (error) {
      console.error('Error running workflow:', error);
      alert(`Error running workflow: ${error.message}\n\nMake sure the backend server is running at ${API_URL}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveWorkflow = async () => {
    try {
      const name = workflowName.trim() || currentWorkflowName || 'Untitled Workflow';
      await saveWorkflow(name);
      setSaveModalOpen(false);
      setWorkflowName('');
      alert(`Workflow "${name}" saved successfully!`);
    } catch (error) {
      alert(`Error saving workflow: ${error.message}`);
    }
  };

  const handleLoadWorkflow = async (workflowId) => {
    try {
      await loadWorkflow(workflowId);
      setLoadModalOpen(false);
    } catch (error) {
      alert(`Error loading workflow: ${error.message}`);
    }
  };

  const activeNodes = useMemo(() => {
    const currentTab = tabs.find((t) => t.key === activeTab);
    if (!currentTab) return [];
    if (!query.trim()) return currentTab.nodes;
    const q = query.toLowerCase();
    return currentTab.nodes.filter((n) => n.label.toLowerCase().includes(q));
  }, [activeTab, query]);

  const isDark = themeMode === 'dark';
  const headerBg = isDark ? 'bg-slate-900' : 'bg-white';
  const headerBorder = isDark ? 'border-slate-700' : 'border-gray-300';
  const innerBorder = isDark ? 'border-slate-700' : 'border-gray-100';
  const textColor = isDark ? 'text-slate-200' : 'text-gray-700';
  const textSecondary = isDark ? 'text-slate-400' : 'text-gray-500';
  const inputBg = isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-gray-200';
  const inputText = isDark ? 'text-slate-200 placeholder:text-slate-500' : 'text-gray-900 placeholder:text-gray-400';

  const getStatusColor = () => {
    switch (executionStatus) {
      case 'running': return 'bg-blue-500';
      case 'completed': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <>
      <div className={`sticky top-0 z-10 ${headerBg} border-b ${headerBorder} shadow-sm flex-shrink-0`}>
        <div className={`flex items-center justify-between px-6 py-2 border-b ${innerBorder}`}>
          <div className="flex items-center gap-6">
            {}
            <div className="relative">
              <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search Nodes"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`w-80 pl-10 pr-4 py-2 ${inputBg} ${inputText} rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
              />
            </div>

            {}
            <div className="flex items-center space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  className={`px-1 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.key
                      ? isDark ? 'text-blue-400 border-blue-400' : 'text-blue-600 border-blue-600'
                      : isDark ? 'text-slate-400 border-transparent hover:text-slate-300 hover:border-slate-600' : 'text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300'
                    }`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {}
          <div className="flex items-center gap-4">

            {}
            <div className="relative" ref={workflowMenuRef}>
              <button
                onClick={() => setWorkflowMenuOpen(!workflowMenuOpen)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition ${isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                title="Workflow"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="text-sm font-medium">{currentWorkflowName}</span>
                <span className="text-xs">▾</span>
              </button>

              {workflowMenuOpen && (
                <div className={`absolute right-0 mt-2 w-48 rounded-lg shadow-lg border py-1 z-50 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'
                  }`}>
                  <button
                    onClick={() => { setWorkflowMenuOpen(false); setSaveModalOpen(true); }}
                    className={`w-full text-left px-4 py-2 text-sm transition ${isDark ? 'text-slate-200 hover:bg-slate-700' : 'text-gray-700 hover:bg-gray-100'
                      }`}
                  >
                    💾 Save Workflow
                  </button>
                  <button
                    onClick={() => { setWorkflowMenuOpen(false); setLoadModalOpen(true); }}
                    className={`w-full text-left px-4 py-2 text-sm transition ${isDark ? 'text-slate-200 hover:bg-slate-700' : 'text-gray-700 hover:bg-gray-100'
                      }`}
                  >
                    📂 Load Workflow
                  </button>
                  <hr className={isDark ? 'border-slate-700' : 'border-gray-200'} />
                  <button
                    onClick={() => { setWorkflowMenuOpen(false); clearWorkflow(); }}
                    className={`w-full text-left px-4 py-2 text-sm transition ${isDark ? 'text-red-400 hover:bg-slate-700' : 'text-red-600 hover:bg-gray-100'
                      }`}
                  >
                    🗑️ Clear Canvas
                  </button>
                </div>
              )}
            </div>

            {}
            <div className="relative" ref={settingsRef}>
              <button
                onClick={() => setSettingsOpen(!settingsOpen)}
                className={`p-2 rounded-lg transition ${isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                title="Settings"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>

              {settingsOpen && (
                <div className={`absolute right-0 mt-2 w-72 rounded-lg shadow-lg border py-3 z-50 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'
                  }`}>
                  <div className="px-4 py-2">
                    <label className={`text-sm font-medium mb-2 block ${isDark ? 'text-slate-200' : 'text-gray-700'}`}>Theme</label>
                    <div className="inline-flex items-center rounded-lg bg-indigo-50 p-1 gap-1">
                      <button
                        onClick={() => setThemeMode('light')}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${themeMode === 'light'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-indigo-600 hover:bg-indigo-100'
                          }`}
                        title="Light mode"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => setThemeMode('dark')}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${themeMode === 'dark'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-indigo-600 hover:bg-indigo-100'
                          }`}
                        title="Dark mode"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className={`px-4 py-2 border-t ${isDark ? 'border-slate-700' : 'border-gray-100'}`}>
                    <label className={`text-sm font-medium mb-2 block ${isDark ? 'text-slate-200' : 'text-gray-700'}`}>Canvas Background</label>
                    <div className="flex items-center gap-2 flex-wrap">
                      {availableColors.map((color) => (
                        <button
                          key={color}
                          onClick={() => setCanvasBackground(color)}
                          className={`w-8 h-8 rounded border-2 transition ${canvasBackground === color
                              ? 'border-indigo-600 ring-2 ring-indigo-200'
                              : 'border-gray-200 hover:border-gray-300'
                            }`}
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {}
            {executionStatus !== 'idle' && (
              <button
                onClick={() => setExecutionPanelOpen(true)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition ${isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                title="View execution status"
              >
                <span className={`w-2 h-2 rounded-full ${getStatusColor()} ${executionStatus === 'running' ? 'animate-pulse' : ''}`} />
                <span className={`text-sm capitalize ${textColor}`}>{executionStatus}</span>
              </button>
            )}

            {}
            <button
              onClick={handleRunWorkflow}
              disabled={isLoading || nodes.length === 0}
              className={`
                px-6 py-2 rounded-lg font-semibold text-sm transition flex items-center gap-2
                ${isLoading || nodes.length === 0
                  ? 'bg-indigo-400 text-white cursor-not-allowed'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800'
                }
              `}
            >
              {isLoading && (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              )}
              {isLoading ? 'Running...' : 'Run Workflow'}
            </button>
          </div>
        </div>

        {}
        <div className="px-6 py-3">
          <div className="flex flex-wrap gap-3">
            {activeNodes.map((node) => (
              <DraggableNode key={node.type} type={node.type} label={node.label} />
            ))}
            {!activeNodes.length && (
              <div className={`text-sm px-3 py-2 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                No nodes match your search.
              </div>
            )}
          </div>
        </div>
      </div>

      {}
      <ExecutionPanel
        isOpen={executionPanelOpen}
        onClose={() => setExecutionPanelOpen(false)}
      />

      {}
      {saveModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-xl p-6 w-96 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <h3 className={`text-lg font-semibold mb-4 ${textColor}`}>Save Workflow</h3>
            <input
              type="text"
              placeholder="Workflow name"
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              className={`w-full px-4 py-2 rounded-lg border mb-4 ${inputBg} ${inputText}`}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSaveModalOpen(false)}
                className={`px-4 py-2 rounded-lg transition ${isDark ? 'text-slate-400 hover:bg-slate-700' : 'text-gray-600 hover:bg-gray-100'
                  }`}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveWorkflow}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {}
      {loadModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-xl p-6 w-96 max-h-96 overflow-y-auto ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <h3 className={`text-lg font-semibold mb-4 ${textColor}`}>Load Workflow</h3>
            {savedWorkflows.length === 0 ? (
              <p className={textSecondary}>No saved workflows found.</p>
            ) : (
              <div className="space-y-2">
                {savedWorkflows.map((wf) => (
                  <button
                    key={wf.id}
                    onClick={() => handleLoadWorkflow(wf.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg border transition ${isDark
                        ? 'border-slate-700 hover:bg-slate-700'
                        : 'border-gray-200 hover:bg-gray-50'
                      }`}
                  >
                    <div className={`font-medium ${textColor}`}>{wf.name}</div>
                    <div className={`text-xs ${textSecondary}`}>
                      {wf.nodeCount} nodes · {wf.edgeCount} edges
                    </div>
                  </button>
                ))}
              </div>
            )}
            <div className="flex justify-end mt-4">
              <button
                onClick={() => setLoadModalOpen(false)}
                className={`px-4 py-2 rounded-lg transition ${isDark ? 'text-slate-400 hover:bg-slate-700' : 'text-gray-600 hover:bg-gray-100'
                  }`}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

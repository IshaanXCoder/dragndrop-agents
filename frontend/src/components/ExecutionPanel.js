
import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store';


export const ExecutionPanel = ({ isOpen, onClose }) => {
  const themeMode = useStore((s) => s.themeMode);
  const executionStatus = useStore((s) => s.executionStatus);
  const executionLogs = useStore((s) => s.executionLogs);
  const executionResult = useStore((s) => s.executionResult);
  const logsEndRef = useRef(null);
  
  const isDark = themeMode === 'dark';
  
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [executionLogs]);
  
  if (!isOpen) return null;
  
  const bgColor = isDark ? 'bg-slate-900' : 'bg-white';
  const borderColor = isDark ? 'border-slate-700' : 'border-gray-200';
  const textColor = isDark ? 'text-slate-200' : 'text-gray-800';
  const textSecondary = isDark ? 'text-slate-400' : 'text-gray-500';
  const logBg = isDark ? 'bg-slate-950' : 'bg-gray-50';
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'running': return 'text-blue-500';
      case 'completed': return 'text-green-500';
      case 'error': return 'text-red-500';
      default: return textSecondary;
    }
  };
  
  const getStatusIcon = (status) => {
    switch (status) {
      case 'running': return '⏳';
      case 'completed': return '✓';
      case 'error': return '✗';
      default: return '○';
    }
  };
  
  return (
    <div className={`fixed right-0 top-0 h-full w-96 ${bgColor} border-l ${borderColor} shadow-xl z-50 flex flex-col`}>
      {}
      <div className={`flex items-center justify-between px-4 py-3 border-b ${borderColor}`}>
        <div className="flex items-center gap-2">
          <span className="text-lg">📊</span>
          <h2 className={`font-semibold ${textColor}`}>Execution Status</h2>
        </div>
        <button
          onClick={onClose}
          className={`p-1 rounded hover:bg-opacity-20 ${isDark ? 'hover:bg-slate-700' : 'hover:bg-gray-200'}`}
        >
          <span className={textSecondary}>✕</span>
        </button>
      </div>
      
      {}
      <div className={`px-4 py-3 border-b ${borderColor}`}>
        <div className="flex items-center gap-2">
          <span className={getStatusColor(executionStatus)}>
            {getStatusIcon(executionStatus)}
          </span>
          <span className={`font-medium capitalize ${getStatusColor(executionStatus)}`}>
            {executionStatus || 'Idle'}
          </span>
        </div>
      </div>
      
      {}
      <div className={`flex-1 overflow-y-auto p-4 ${logBg}`}>
        <h3 className={`text-sm font-semibold mb-3 ${textColor}`}>Execution Logs</h3>
        {executionLogs.length === 0 ? (
          <p className={`text-sm ${textSecondary}`}>No logs yet. Run a workflow to see execution details.</p>
        ) : (
          <div className="space-y-2">
            {executionLogs.map((log, index) => (
              <div
                key={index}
                className={`text-xs p-2 rounded ${isDark ? 'bg-slate-800' : 'bg-white'} border ${borderColor}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={getStatusColor(log.status)}>
                    {getStatusIcon(log.status)}
                  </span>
                  <span className={`font-mono font-medium ${textColor}`}>
                    {log.nodeId}
                  </span>
                  <span className={`text-[10px] ${textSecondary}`}>
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className={textSecondary}>{log.message}</p>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        )}
      </div>
      
      {}
      {executionResult && (
        <div className={`p-4 border-t ${borderColor}`}>
          <h3 className={`text-sm font-semibold mb-2 ${textColor}`}>
            {executionResult.success ? '✅ Output' : '❌ Error'}
          </h3>
          {executionResult.success ? (
            <div className={`text-sm ${logBg} p-3 rounded border ${borderColor} max-h-40 overflow-y-auto`}>
              {Object.entries(executionResult.finalOutputs || {}).map(([key, value]) => (
                <div key={key} className="mb-2">
                  <span className={`font-medium ${textColor}`}>{key}:</span>
                  <pre className={`mt-1 whitespace-pre-wrap text-xs ${textSecondary}`}>
                    {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-red-500">{executionResult.error}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default ExecutionPanel;

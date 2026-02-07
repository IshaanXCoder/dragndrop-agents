
import { create } from "zustand";
import {
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
} from 'reactflow';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export const useStore = create((set, get) => ({
  nodes: [],
  edges: [],
  nodeIDs: {},
  reactFlowInstance: null,
  reactFlowWrapper: null,
  setReactFlowInstance: (instance) => set({ reactFlowInstance: instance }),
  setReactFlowWrapper: (wrapper) => set({ reactFlowWrapper: wrapper }),

  nodesCollapsed: false,
  setNodesCollapsed: (collapsed) => set({ nodesCollapsed: collapsed }),
  canvasTheme: 'white',
  themeMode: 'light',
  setThemeMode: (mode) => {
    const firstLightColor = '#ffffff';
    const firstDarkColor = '#020617';
    const newBackground = mode === 'dark' ? firstDarkColor : firstLightColor;
    set({ themeMode: mode, canvasBackground: newBackground });
  },
  canvasBackground: '#ffffff',
  setCanvasBackground: (color) => set({ canvasBackground: color }),
  minimapPosition: 'bottom-right',
  setMinimapPosition: (position) => set({ minimapPosition: position }),

  executionStatus: 'idle', // 'idle' | 'running' | 'completed' | 'error'
  executionLogs: [],
  executionResult: null,
  executionPanelOpen: false,
  setExecutionPanelOpen: (open) => set({ executionPanelOpen: open }),

  currentWorkflowId: null,
  currentWorkflowName: 'Untitled Workflow',
  savedWorkflows: [],

  getNodeID: (type) => {
    const newIDs = { ...get().nodeIDs };
    if (newIDs[type] === undefined) {
      newIDs[type] = 0;
    }
    newIDs[type] += 1;
    set({ nodeIDs: newIDs });
    return `${type}-${newIDs[type]}`;
  },

  addNode: (node) => {
    set({
      nodes: [...get().nodes, node]
    });
  },

  addNodeAtCenter: (type) => {
    const { reactFlowInstance, reactFlowWrapper } = get();
    if (!reactFlowInstance || !reactFlowWrapper) return;

    const reactFlowBounds = reactFlowWrapper.getBoundingClientRect();
    const centerX = reactFlowBounds.width / 2;
    const centerY = reactFlowBounds.height / 2;

    const position = reactFlowInstance.project({
      x: centerX,
      y: centerY,
    });

    const nodeID = get().getNodeID(type);
    const newNode = {
      id: nodeID,
      type,
      position,
      data: { id: nodeID, nodeType: type },
    };

    get().addNode(newNode);
    return newNode;
  },

  onNodesChange: (changes) => {
    set({
      nodes: applyNodeChanges(changes, get().nodes),
    });
  },

  onEdgesChange: (changes) => {
    set({
      edges: applyEdgeChanges(changes, get().edges),
    });
  },

  onConnect: (connection) => {
    set({
      edges: addEdge({ ...connection, type: 'smoothstep', animated: true, markerEnd: { type: MarkerType.Arrow, height: '20px', width: '20px' } }, get().edges),
    });
  },

  createEdge: (source, target, sourceHandle = null, targetHandle = null) => {
    const edges = get().edges;
    const exists = edges.some(e =>
      e.source === source &&
      e.target === target &&
      (!sourceHandle || e.sourceHandle === sourceHandle) &&
      (!targetHandle || e.targetHandle === targetHandle)
    );
    if (exists) return;

    const connection = {
      source,
      target,
      sourceHandle: sourceHandle || undefined,
      targetHandle: targetHandle || undefined,
    };

    get().onConnect(connection);
  },

  setCanvasTheme: (theme) => {
    set({ canvasTheme: theme });
  },

  updateNodeField: (nodeId, fieldName, fieldValue) => {
    set({
      nodes: get().nodes.map((node) => {
        if (node.id === nodeId) {
          node.data = { ...node.data, [fieldName]: fieldValue };
        }

        return node;
      }),
    });
  },


  executeWorkflow: async (inputs = {}) => {
    const { nodes, edges } = get();

    set({
      executionStatus: 'running',
      executionLogs: [],
      executionResult: null,
      executionPanelOpen: true,
    });

    const addLog = (log) => {
      set({ executionLogs: [...get().executionLogs, log] });
    };

    addLog({
      nodeId: 'system',
      status: 'running',
      message: 'Starting workflow execution...',
      timestamp: new Date().toISOString(),
    });

    try {
      const nodesWithData = nodes.map(node => ({
        id: node.id,
        type: node.type,
        position: node.position,
        data: {
          ...node.data,
          inputValue: inputs[node.data?.inputName] || inputs[node.id] || node.data?.inputValue,
        }
      }));

      const response = await fetch(`${API_URL}/pipelines/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodes: nodesWithData,
          edges: edges.map(e => ({
            id: e.id,
            source: e.source,
            target: e.target,
            sourceHandle: e.sourceHandle,
            targetHandle: e.targetHandle,
          })),
          inputs: inputs,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      Object.values(result.nodeResults || {}).forEach(nodeResult => {
        addLog({
          nodeId: nodeResult.nodeId,
          status: nodeResult.status,
          message: nodeResult.error || `Completed with output: ${JSON.stringify(nodeResult.output)}`,
          timestamp: nodeResult.endTime || new Date().toISOString(),
        });
      });

      addLog({
        nodeId: 'system',
        status: result.success ? 'completed' : 'error',
        message: result.success ? 'Workflow completed successfully!' : `Error: ${result.error}`,
        timestamp: new Date().toISOString(),
      });

      set({
        executionStatus: result.success ? 'completed' : 'error',
        executionResult: result,
      });

      return result;

    } catch (error) {
      console.error('Workflow execution error:', error);

      addLog({
        nodeId: 'system',
        status: 'error',
        message: `Execution failed: ${error.message}`,
        timestamp: new Date().toISOString(),
      });

      set({
        executionStatus: 'error',
        executionResult: { success: false, error: error.message },
      });

      throw error;
    }
  },


  saveWorkflow: async (name = null) => {
    const { nodes, edges, currentWorkflowName } = get();
    const workflowName = name || currentWorkflowName;

    try {
      const response = await fetch(`${API_URL}/workflows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: workflowName,
          description: '',
          nodes: nodes.map(n => ({
            id: n.id,
            type: n.type,
            position: n.position,
            data: n.data,
          })),
          edges: edges.map(e => ({
            id: e.id,
            source: e.source,
            target: e.target,
            sourceHandle: e.sourceHandle,
            targetHandle: e.targetHandle,
          })),
        }),
      });

      if (!response.ok) throw new Error('Failed to save workflow');

      const result = await response.json();
      set({
        currentWorkflowId: result.id,
        currentWorkflowName: workflowName,
      });

      return result.id;
    } catch (error) {
      console.error('Save workflow error:', error);
      throw error;
    }
  },

  loadWorkflow: async (workflowId) => {
    try {
      const response = await fetch(`${API_URL}/workflows/${workflowId}`);
      if (!response.ok) throw new Error('Failed to load workflow');

      const workflow = await response.json();

      const nodeIDs = {};
      workflow.nodes.forEach(node => {
        const [type, num] = node.id.split('-');
        const numInt = parseInt(num) || 0;
        if (!nodeIDs[type] || nodeIDs[type] < numInt) {
          nodeIDs[type] = numInt;
        }
      });

      set({
        nodes: workflow.nodes,
        edges: workflow.edges,
        nodeIDs: nodeIDs,
        currentWorkflowId: workflow.id,
        currentWorkflowName: workflow.name,
      });

      return workflow;
    } catch (error) {
      console.error('Load workflow error:', error);
      throw error;
    }
  },

  listWorkflows: async () => {
    try {
      const response = await fetch(`${API_URL}/workflows`);
      if (!response.ok) throw new Error('Failed to list workflows');

      const workflows = await response.json();
      set({ savedWorkflows: workflows });
      return workflows;
    } catch (error) {
      console.error('List workflows error:', error);
      throw error;
    }
  },

  clearWorkflow: () => {
    set({
      nodes: [],
      edges: [],
      nodeIDs: {},
      currentWorkflowId: null,
      currentWorkflowName: 'Untitled Workflow',
      executionStatus: 'idle',
      executionLogs: [],
      executionResult: null,
    });
  },
}));


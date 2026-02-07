
import { useState, useRef, useCallback, useEffect } from 'react';
import ReactFlow, { Controls, Background, MiniMap } from 'reactflow';
import { useStore } from './store';
import { shallow } from 'zustand/shallow';
import { InputNode } from './nodes/inputNode';
import { LLMNode } from './nodes/llmNode';
import { OutputNode } from './nodes/outputNode';
import { TextNode } from './nodes/textNode';
import { DelayNode } from './nodes/delayNode';
import { HttpNode } from './nodes/httpNode';
import { MathNode } from './nodes/mathNode';
import { BranchNode } from './nodes/branchNode';
import { TemplateNode } from './nodes/templateNode';

import 'reactflow/dist/style.css';

const gridSize = 20;
const proOptions = { hideAttribution: true };
const nodeTypes = {
  customInput: InputNode,
  llm: LLMNode,
  customOutput: OutputNode,
  text: TextNode,
  delay: DelayNode,
  http: HttpNode,
  math: MathNode,
  branch: BranchNode,
  template: TemplateNode,
};

const selector = (state) => ({
  nodes: state.nodes,
  edges: state.edges,
  getNodeID: state.getNodeID,
  addNode: state.addNode,
  onNodesChange: state.onNodesChange,
  onEdgesChange: state.onEdgesChange,
  onConnect: state.onConnect,
  canvasBackground: state.canvasBackground,
  themeMode: state.themeMode,
  nodesCollapsed: state.nodesCollapsed,
  setNodesCollapsed: state.setNodesCollapsed,
  minimapPosition: state.minimapPosition,
  setMinimapPosition: state.setMinimapPosition,
  setReactFlowInstance: state.setReactFlowInstance,
  setReactFlowWrapper: state.setReactFlowWrapper,
});

export const PipelineUI = () => {
    const reactFlowWrapper = useRef(null);
    const [reactFlowInstance, setReactFlowInstance] = useState(null);
    const touchStartX = useRef(null);
    const touchStartY = useRef(null);
    const gestureState = useRef({ mode: null });
    const {
      nodes,
      edges,
      getNodeID,
      addNode,
      onNodesChange,
      onEdgesChange,
      onConnect,
      canvasBackground,
      themeMode,
      nodesCollapsed,
      setNodesCollapsed,
      minimapPosition,
      setMinimapPosition,
      setReactFlowInstance: setStoreReactFlowInstance,
      setReactFlowWrapper: setStoreReactFlowWrapper,
    } = useStore(selector, shallow);
    const [locked, setLocked] = useState(false);
    const [zoomPct, setZoomPct] = useState(100);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [interactionMode, setInteractionMode] = useState('select'); // 'select' | 'pan'
    const [minimapCollapsed, setMinimapCollapsed] = useState(false);

    const getInitNodeData = (nodeID, type) => {
      let nodeData = { id: nodeID, nodeType: `${type}` };
      return nodeData;
    }

    const onDrop = useCallback(
        (event) => {
          event.preventDefault();
    
          const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
          if (event?.dataTransfer?.getData('application/reactflow')) {
            const appData = JSON.parse(event.dataTransfer.getData('application/reactflow'));
            const type = appData?.nodeType;
      
            if (typeof type === 'undefined' || !type) {
              return;
            }
      
            const position = reactFlowInstance.project({
              x: event.clientX - reactFlowBounds.left,
              y: event.clientY - reactFlowBounds.top,
            });

            const nodeID = getNodeID(type);
            const newNode = {
              id: nodeID,
              type,
              position,
              data: getInitNodeData(nodeID, type),
            };
      
            addNode(newNode);
          }
        },
        [reactFlowInstance]
    );

    const onDragOver = useCallback((event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    const getDistance = (touches) => {
      const [a, b] = touches;
      const dx = a.clientX - b.clientX;
      const dy = a.clientY - b.clientY;
      return Math.hypot(dx, dy);
    };
    const getMidpoint = (touches) => {
      const [a, b] = touches;
      return {
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
      };
    };

    const handleTouchStart = (event) => {
      if (!event.touches || event.touches.length === 0) return;

      if (event.touches.length === 2) {
        event.preventDefault();
        const startViewport =
          reactFlowInstance?.getViewport?.() || { x: 0, y: 0, zoom: 1 };
        gestureState.current = {
          mode: 'pinchPan',
          startDistance: getDistance(event.touches),
          startMidpoint: getMidpoint(event.touches),
          startViewport,
        };
        touchStartX.current = null;
        touchStartY.current = null;
        return;
      }

      touchStartX.current = event.touches[0].clientX;
      touchStartY.current = event.touches[0].clientY;
      gestureState.current = { mode: 'singleSwipe' };
    };

    const handleTouchMove = (event) => {
      if (gestureState.current.mode !== 'pinchPan') return;
      if (!reactFlowInstance || event.touches.length !== 2) return;

      event.preventDefault();
      const { startDistance, startMidpoint, startViewport } = gestureState.current;
      if (!startDistance || !startMidpoint || !startViewport) return;

      const distance = getDistance(event.touches);
      const midpoint = getMidpoint(event.touches);

      const deltaX = midpoint.x - startMidpoint.x;
      const deltaY = midpoint.y - startMidpoint.y;

      const zoomFactor = distance / Math.max(startDistance, 0.0001);
      const distanceChange = Math.abs(zoomFactor - 1);
      const pinchThreshold = 0.05; // 5% distance change -> treat as zoom

      const nextZoom =
        distanceChange > pinchThreshold
          ? clamp(startViewport.zoom * zoomFactor, 0.2, 2.5)
          : startViewport.zoom;

      reactFlowInstance.setViewport({
        x: startViewport.x + deltaX,
        y: startViewport.y + deltaY,
        zoom: nextZoom,
      });
    };

    const handleTouchEnd = (event) => {
      if (gestureState.current.mode === 'pinchPan') {
        gestureState.current = { mode: null };
        return;
      }

      if (touchStartX.current === null || touchStartY.current === null) return;

      const touchEndX = event.changedTouches[0].clientX;
      const touchEndY = event.changedTouches[0].clientY;

      const deltaX = touchStartX.current - touchEndX;
      const deltaY = touchStartY.current - touchEndY;

      const swipeThreshold = 50; // minimum px to consider a swipe

      if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > swipeThreshold) {
        if (deltaY > 0) {
          window.scrollBy({
            top: window.innerHeight * 0.8,
            left: 0,
            behavior: 'smooth',
          });
        } else {
          window.scrollBy({
            top: -window.innerHeight * 0.8,
            left: 0,
            behavior: 'smooth',
          });
        }
      } else if (Math.abs(deltaX) > swipeThreshold) {
        if (deltaX > 0) {
          window.scrollBy({
            top: 0,
            left: window.innerWidth * 0.8,
            behavior: 'smooth',
          });
        } else {
          window.scrollBy({
            top: 0,
            left: -window.innerWidth * 0.8,
            behavior: 'smooth',
          });
        }
      }

      touchStartX.current = null;
      touchStartY.current = null;
      gestureState.current = { mode: null };
    };

    useEffect(() => {
      const wrapperEl = reactFlowWrapper.current;
      if (!wrapperEl || !reactFlowInstance) return;

      const handleWheel = (event) => {
        if (!reactFlowInstance) return;
        const viewport = reactFlowInstance.getViewport?.();
        if (!viewport) return;

        if (event.ctrlKey) {
          event.preventDefault();
          const zoomStep = 0.0015;
          const nextZoom = clamp(
            viewport.zoom - event.deltaY * zoomStep,
            0.2,
            2.5
          );
          if (reactFlowInstance.zoomTo) {
            reactFlowInstance.zoomTo(nextZoom);
          } else {
            reactFlowInstance.setViewport({
              x: viewport.x,
              y: viewport.y,
              zoom: nextZoom,
            });
          }
          return;
        }

        event.preventDefault();
        const panFactor = 1 / Math.max(viewport.zoom, 0.0001);
        reactFlowInstance.setViewport({
          x: viewport.x - event.deltaX * panFactor,
          y: viewport.y - event.deltaY * panFactor,
          zoom: viewport.zoom,
        });
      };

      wrapperEl.addEventListener('wheel', handleWheel, { passive: false });
      return () => wrapperEl.removeEventListener('wheel', handleWheel);
    }, [reactFlowInstance]);

    const getGridColor = (bgColor) => {
      const hex = bgColor.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      const brightness = (r * 299 + g * 587 + b * 114) / 1000;
      if (brightness > 200) return 'rgba(0, 0, 0, 0.1)';
      if (brightness > 150) return 'rgba(0, 0, 0, 0.15)';
      return 'rgba(255, 255, 255, 0.1)';
    };

    const canvasConfig = {
      background: canvasBackground || '#ffffff',
      gridColor: getGridColor(canvasBackground || '#ffffff'),
      wrapperClass: themeMode === 'dark' ? 'canvas-theme-dark' : 'canvas-theme-light',
    };

    const handleZoomChange = useCallback((nextZoom) => {
      if (!reactFlowInstance) return;
      reactFlowInstance.zoomTo?.(nextZoom);
    }, [reactFlowInstance]);

    const handleZoomIn = useCallback(() => {
      if (!reactFlowInstance) return;
      const current = reactFlowInstance.getZoom?.() || 1;
      handleZoomChange(Math.min(current + 0.1, 2.5));
    }, [reactFlowInstance, handleZoomChange]);

    const handleZoomOut = useCallback(() => {
      if (!reactFlowInstance) return;
      const current = reactFlowInstance.getZoom?.() || 1;
      handleZoomChange(Math.max(current - 0.1, 0.2));
    }, [reactFlowInstance, handleZoomChange]);

    const handleFitView = useCallback(() => {
      reactFlowInstance?.fitView?.({ padding: 0.2, duration: 300 });
    }, [reactFlowInstance]);

    const toggleLocked = (e) => {
      e?.stopPropagation();
      e?.preventDefault();
      setLocked((prev) => !prev);
    };
    const toggleMode = (e) => {
      e?.stopPropagation();
      e?.preventDefault();
      setInteractionMode((prev) => (prev === 'select' ? 'pan' : 'select'));
    };

    const handleFullscreen = useCallback(() => {
      const el = reactFlowWrapper.current;
      if (!el) return;
      if (!document.fullscreenElement) {
        el.requestFullscreen?.().then(() => setIsFullscreen(true));
      } else {
        document.exitFullscreen?.().then(() => setIsFullscreen(false));
      }
    }, []);

    useEffect(() => {
      const onFsChange = () => {
        setIsFullscreen(!!document.fullscreenElement);
      };
      document.addEventListener('fullscreenchange', onFsChange);
      return () => document.removeEventListener('fullscreenchange', onFsChange);
    }, []);

    const onMove = useCallback((_, viewport) => {
      if (!viewport?.zoom) return;
      setZoomPct(Math.round(viewport.zoom * 100));
    }, []);

    const graphExceedsViewport = nodes.length > 3 || zoomPct < 90;

    const toggleMinimap = (e) => {
      e?.stopPropagation();
      e?.preventDefault();
      setMinimapCollapsed((prev) => !prev);
    };

    useEffect(() => {
      if (reactFlowWrapper.current) {
        setStoreReactFlowWrapper(reactFlowWrapper.current);
      }
    }, [reactFlowWrapper, setStoreReactFlowWrapper]);

    return (
        <>
        <div
            ref={reactFlowWrapper}
            className={`${canvasConfig.wrapperClass} w-full h-full`}
            style={{ width: '100%', height: '100%' }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onInit={(instance) => {
                  setReactFlowInstance(instance);
                  setStoreReactFlowInstance(instance);
                }}
                nodeTypes={nodeTypes}
                proOptions={proOptions}
                style={{ background: canvasConfig.background }}
                snapGrid={[gridSize, gridSize]}
                connectionLineType='smoothstep'
                zoomOnScroll={!locked}
                zoomOnPinch={!locked}
                panOnScroll={!locked}
                panOnDrag={!locked && interactionMode === 'pan'}
                selectionOnDrag={!locked && interactionMode === 'select'}
                nodesDraggable={!locked}
                nodesConnectable={!locked}
                elementsSelectable={!locked}
                multiSelectionKeyCode="Meta"
                onMove={onMove}
            >
                <Background color={canvasConfig.gridColor} gap={gridSize} />
                
                {}
                <div className="absolute bottom-20 left-6 flex flex-col items-center gap-2 z-50" style={{ pointerEvents: 'auto' }}>
                  <span className={`text-sm font-semibold px-2 py-1 rounded ${
                    themeMode === 'dark' 
                      ? 'text-slate-200 bg-slate-800/95' 
                      : 'text-slate-700 bg-white/95'
                  }`}>
                    {zoomPct}%
                  </span>
                  <div className={`flex flex-col overflow-hidden rounded-2xl border shadow ${
                    themeMode === 'dark'
                      ? 'border-slate-700 bg-slate-800/95'
                      : 'border-slate-200 bg-white/95'
                  }`}>
                    <button
                      onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleZoomIn(); }}
                      onMouseDown={(e) => { e.stopPropagation(); }}
                      className={`px-3 py-2 text-base border-b transition ${
                        themeMode === 'dark'
                          ? 'text-slate-200 hover:bg-slate-700 border-slate-700'
                          : 'text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                      title="Zoom in"
                    >
                      +
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleZoomOut(); }}
                      onMouseDown={(e) => { e.stopPropagation(); }}
                      className={`px-3 py-2 text-base border-b transition ${
                        themeMode === 'dark'
                          ? 'text-slate-200 hover:bg-slate-700 border-slate-700'
                          : 'text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                      title="Zoom out"
                    >
                      −
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleFitView(); }}
                      onMouseDown={(e) => { e.stopPropagation(); }}
                      className={`px-3 py-2 text-xs font-semibold transition ${
                        themeMode === 'dark'
                          ? 'text-slate-200 hover:bg-slate-700'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                      title="Fit view"
                    >
                      ⤢
                    </button>
                  </div>
                </div>

                {}
                <div className="absolute bottom-12 right-10 z-50" style={{ pointerEvents: 'auto' }}>
                  <div className={`inline-flex items-center gap-3 rounded-full border px-4 py-2 shadow ${
                    themeMode === 'dark'
                      ? 'border-slate-700 bg-slate-800/95'
                      : 'border-slate-200 bg-white/95'
                  }`}>
                    <button
                      onClick={toggleLocked}
                      onMouseDown={(e) => { e.stopPropagation(); }}
                      className={`text-lg transition ${
                        themeMode === 'dark'
                          ? locked ? 'text-slate-200 hover:text-slate-100 opacity-100' : 'text-slate-400 hover:text-slate-300 opacity-70'
                          : locked ? 'text-slate-800 hover:text-slate-900 opacity-100' : 'text-slate-600 hover:text-slate-700 opacity-70'
                      }`}
                      title={locked ? 'Unlock canvas (enable edit/drag)' : 'Lock canvas (prevent edits/drags)'}
                    >
                      {locked ? '🔒' : '🔓'}
                    </button>

                    <button
                      onClick={toggleMode}
                      onMouseDown={(e) => { e.stopPropagation(); }}
                      className={`text-lg transition ${
                        themeMode === 'dark'
                          ? interactionMode === 'pan' ? 'text-slate-200 hover:text-slate-100 opacity-100' : 'text-slate-400 hover:text-slate-300 opacity-70'
                          : interactionMode === 'pan' ? 'text-slate-800 hover:text-slate-900 opacity-100' : 'text-slate-600 hover:text-slate-700 opacity-70'
                      }`}
                      title={interactionMode === 'pan' ? 'Pan mode: drag to move canvas' : 'Select mode: drag to select nodes'}
                    >
                      {interactionMode === 'pan' ? '✊' : '↖'}
                    </button>

                    {nodes.length > 0 && (
                      <button
                        onClick={toggleMinimap}
                        onMouseDown={(e) => { e.stopPropagation(); }}
                        className={`text-lg transition ${
                          themeMode === 'dark'
                            ? !minimapCollapsed && graphExceedsViewport ? 'text-slate-200 hover:text-slate-100 opacity-100' : 'text-slate-400 hover:text-slate-300 opacity-70'
                            : !minimapCollapsed && graphExceedsViewport ? 'text-slate-800 hover:text-slate-900 opacity-100' : 'text-slate-600 hover:text-slate-700 opacity-70'
                        }`}
                        title={minimapCollapsed ? 'Show minimap' : 'Hide minimap'}
                      >
                        {minimapCollapsed ? '⌄' : '^'}
                      </button>
                    )}
                  </div>
                </div>

                {}
                {nodes.length > 0 && graphExceedsViewport && !minimapCollapsed && (
                  <div 
                    className="absolute bottom-20 right-6 z-50 transition-opacity duration-200" 
                    style={{ pointerEvents: 'auto' }}
                  >
                    <div className={`rounded-2xl border shadow overflow-hidden ${
                      themeMode === 'dark' 
                        ? 'border-slate-700 bg-slate-950' 
                        : 'border-slate-200 bg-white/95'
                    }`}>
                      <MiniMap
                        className="rounded-2xl"
                        style={{
                          width: 240,
                          height: 160,
                          backgroundColor: themeMode === 'dark' ? '#020617' : undefined,
                        }}
                        nodeColor={(node) => {
                          if (node.type?.includes('input') || node.type === 'customInput') return '#4f46e5';
                          if (node.type?.includes('output') || node.type === 'customOutput') return '#10b981';
                          if (node.type === 'llm') return '#f59e0b';
                          return '#6b7280';
                        }}
                        maskColor={themeMode === 'dark' ? 'rgba(148, 163, 184, 0.2)' : 'rgba(99, 102, 241, 0.2)'}
                        maskStrokeColor={themeMode === 'dark' ? 'rgba(148, 163, 184, 0.5)' : 'rgba(99, 102, 241, 0.5)'}
                        maskStrokeWidth={2}
                        pannable={true}
                        zoomable={true}
                        onClick={(event, position) => {
                          if (reactFlowInstance && position) {
                            reactFlowInstance.setCenter(position.x, position.y, { duration: 300 });
                          }
                        }}
                      />
                    </div>
                  </div>
                )}
            </ReactFlow>
        </div>
        </>
    )
}

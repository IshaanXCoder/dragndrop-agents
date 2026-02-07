
"""
Backend Architecture Overview:
=============================

This FastAPI application provides the backend for an n8n-like workflow automation system
with AI agent capabilities powered by Google's Gemini API.

Key Components:
- /pipelines/parse: DAG validation (existing endpoint, preserved)
- /pipelines/execute: Execute workflow with AI agents
- /workflows/*: Save, load, list, delete workflows
- WebSocket /ws/execute: Real-time execution status updates

Agent System:
- Modular agent architecture in agents/ directory
- Each node type has a corresponding agent
- Agents are registered in AgentRegistry for easy lookup
- New agents can be added by subclassing BaseAgent

Execution Flow:
1. Frontend sends workflow (nodes + edges) to /pipelines/execute
2. Executor topologically sorts nodes
3. Each node is executed by its corresponding agent
4. Outputs are passed to downstream nodes via edges
5. Final outputs are collected and returned
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from collections import defaultdict, deque
import logging
import json
import asyncio

try:
    from .config import config
    from .models import (
        Node, Edge, Workflow, WorkflowSaveRequest, WorkflowListItem,
        ExecutionRequest, ExecutionResponse, ExecutionLogMessage, NodeStatus
    )
    from .storage import storage
    from .executor import create_executor
except ImportError:
    from config import config
    from models import (
        Node, Edge, Workflow, WorkflowSaveRequest, WorkflowListItem,
        ExecutionRequest, ExecutionResponse, ExecutionLogMessage, NodeStatus
    )
    from storage import storage
    from executor import create_executor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

config.ensure_dirs()

app = FastAPI(
    title="Agentic Workflow API",
    description="Backend for visual workflow automation with AI agents",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



class LegacyEdge(BaseModel):
    id: str
    source: str
    target: str
    sourceHandle: str = None
    targetHandle: str = None


class LegacyNode(BaseModel):
    id: str
    type: str
    position: Dict[str, float]
    data: Dict[str, Any] = {}


class PipelineRequest(BaseModel):
    nodes: List[LegacyNode]
    edges: List[LegacyEdge]



@app.get('/')
def read_root():
    """Health check endpoint."""
    return {
        'status': 'ok',
        'service': 'Agentic Workflow API',
        'version': '1.0.0'
    }



def check_is_dag(edges: List[LegacyEdge], nodes: List[LegacyNode]) -> bool:
    """
    Validate if the workflow is a Directed Acyclic Graph using Kahn's algorithm.
    Time complexity: O(V+E)
    """
    node_ids = {node.id for node in nodes}
    
    if len(node_ids) == 0:
        return True
    
    if len(edges) == 0:
        return True
    
    graph = defaultdict(list)
    in_degree = defaultdict(int)
    
    for node_id in node_ids:
        in_degree[node_id] = 0
    
    for edge in edges:
        source = edge.source
        target = edge.target
        
        if source in node_ids and target in node_ids:
            graph[source].append(target)
            in_degree[target] += 1
    
    queue = deque([node_id for node_id in node_ids if in_degree[node_id] == 0])
    processed_count = 0
    
    while queue:
        node = queue.popleft()
        processed_count += 1
        
        for neighbor in graph[node]:
            in_degree[neighbor] -= 1
            if in_degree[neighbor] == 0:
                queue.append(neighbor)
    
    return processed_count == len(node_ids)


@app.post('/pipelines/parse')
def parse_pipeline(pipeline: PipelineRequest):
    """
    Parse and validate a pipeline.
    Returns node count, edge count, and DAG validation result.
    """
    nodes = pipeline.nodes
    edges = pipeline.edges
    
    num_nodes = len(nodes)
    num_edges = len(edges)
    
    is_dag = check_is_dag(edges, nodes)
    
    return {
        'num_nodes': num_nodes,
        'num_edges': num_edges,
        'is_dag': is_dag
    }



@app.post('/pipelines/execute', response_model=ExecutionResponse)
async def execute_pipeline(request: ExecutionRequest):
    """
    Execute a workflow pipeline.
    
    This endpoint:
    1. Validates the workflow is a DAG
    2. Creates an executor instance
    3. Runs each node through its corresponding agent
    4. Returns execution results and outputs
    """
    logger.info(f"Executing pipeline with {len(request.nodes)} nodes")
    
    legacy_nodes = [LegacyNode(id=n.id, type=n.type, position=n.position.model_dump()) for n in request.nodes]
    legacy_edges = [LegacyEdge(id=e.id, source=e.source, target=e.target, sourceHandle=e.sourceHandle, targetHandle=e.targetHandle) for e in request.edges]
    
    if not check_is_dag(legacy_edges, legacy_nodes):
        raise HTTPException(status_code=400, detail="Workflow contains cycles and cannot be executed")
    
    executor = create_executor()
    result = await executor.execute(request)
    
    return result



@app.post('/workflows', response_model=Dict[str, str])
async def save_workflow(request: WorkflowSaveRequest):
    """
    Save a workflow for later use.
    Returns the workflow ID.
    """
    workflow = Workflow(
        name=request.name,
        description=request.description,
        nodes=request.nodes,
        edges=request.edges,
    )
    
    workflow_id = storage.save(workflow)
    logger.info(f"Saved workflow: {workflow_id}")
    
    return {"id": workflow_id}


@app.get('/workflows', response_model=List[WorkflowListItem])
async def list_workflows():
    """List all saved workflows."""
    return storage.list_all()


@app.get('/workflows/{workflow_id}', response_model=Workflow)
async def get_workflow(workflow_id: str):
    """Load a specific workflow by ID."""
    workflow = storage.load(workflow_id)
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow


@app.delete('/workflows/{workflow_id}')
async def delete_workflow(workflow_id: str):
    """Delete a workflow."""
    if not storage.delete(workflow_id):
        raise HTTPException(status_code=404, detail="Workflow not found")
    return {"status": "deleted"}



class ConnectionManager:
    """Manages WebSocket connections for real-time updates."""
    
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
    
    async def connect(self, websocket: WebSocket, execution_id: str):
        await websocket.accept()
        self.active_connections[execution_id] = websocket
    
    def disconnect(self, execution_id: str):
        if execution_id in self.active_connections:
            del self.active_connections[execution_id]
    
    async def send_log(self, log: ExecutionLogMessage):
        execution_id = log.executionId
        if execution_id in self.active_connections:
            websocket = self.active_connections[execution_id]
            try:
                await websocket.send_json(log.model_dump(mode="json"))
            except Exception:
                self.disconnect(execution_id)


manager = ConnectionManager()


@app.websocket('/ws/execute')
async def websocket_execute(websocket: WebSocket):
    """
    WebSocket endpoint for real-time workflow execution.
    
    Protocol:
    1. Client connects
    2. Client sends workflow JSON (same format as /pipelines/execute)
    3. Server streams execution logs as JSON messages
    4. Server sends final result when complete
    5. Connection closes
    """
    await websocket.accept()
    execution_id = ""
    
    try:
        data = await websocket.receive_json()
        request = ExecutionRequest(**data)
        
        async def log_callback(log: ExecutionLogMessage):
            try:
                await websocket.send_json({
                    "type": "log",
                    "data": log.model_dump(mode="json")
                })
            except Exception:
                pass
        
        executor = create_executor(log_callback=lambda log: asyncio.create_task(log_callback(log)))
        execution_id = executor.execution_id
        
        result = await executor.execute(request)
        
        await websocket.send_json({
            "type": "result",
            "data": result.model_dump(mode="json")
        })
        
    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected: {execution_id}")
    except Exception as e:
        logger.exception("WebSocket execution error")
        try:
            await websocket.send_json({
                "type": "error",
                "data": {"message": str(e)}
            })
        except Exception:
            pass
    finally:
        await websocket.close()



@app.get('/api/info')
def api_info():
    """Get API information and available agent types."""
    from .agents import registry
    
    return {
        'version': '1.0.0',
        'agents': registry.list_types(),
        'endpoints': {
            'health': '/',
            'parse': '/pipelines/parse',
            'execute': '/pipelines/execute',
            'workflows': '/workflows',
            'websocket': '/ws/execute',
        }
    }

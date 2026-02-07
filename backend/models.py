
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from enum import Enum
from datetime import datetime


class NodeStatus(str, Enum):
    """Status of a node during workflow execution."""
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    ERROR = "error"
    SKIPPED = "skipped"


class Edge(BaseModel):
    """Represents a connection between two nodes."""
    id: str
    source: str
    target: str
    sourceHandle: Optional[str] = None
    targetHandle: Optional[str] = None


class NodePosition(BaseModel):
    """Position of a node on the canvas."""
    x: float
    y: float


class NodeData(BaseModel):
    """Data associated with a node."""
    id: str
    nodeType: str
    model: Optional[str] = None
    temperature: Optional[str] = None
    maxTokens: Optional[str] = None
    systemPrompt: Optional[str] = None
    userPrompt: Optional[str] = None
    inputName: Optional[str] = None
    inputType: Optional[str] = None
    inputValue: Optional[str] = None  # Runtime input value
    outputName: Optional[str] = None
    outputType: Optional[str] = None
    outputValue: Optional[str] = None
    text: Optional[str] = None
    delay: Optional[int] = None
    url: Optional[str] = None
    method: Optional[str] = None
    headers: Optional[Dict[str, str]] = None
    body: Optional[str] = None
    operation: Optional[str] = None
    operandA: Optional[str] = None
    operandB: Optional[str] = None
    condition: Optional[str] = None
    template: Optional[str] = None
    
    class Config:
        extra = "allow"


class Node(BaseModel):
    """Represents a node in the workflow."""
    id: str
    type: str
    position: NodePosition
    data: NodeData


class Workflow(BaseModel):
    """Complete workflow definition."""
    id: Optional[str] = None
    name: str = "Untitled Workflow"
    description: str = ""
    nodes: List[Node]
    edges: List[Edge]
    createdAt: Optional[datetime] = None
    updatedAt: Optional[datetime] = None


class NodeExecutionResult(BaseModel):
    """Result of executing a single node."""
    nodeId: str
    status: NodeStatus
    output: Any = None
    error: Optional[str] = None
    startTime: datetime
    endTime: Optional[datetime] = None
    logs: List[str] = Field(default_factory=list)


class ExecutionRequest(BaseModel):
    """Request to execute a workflow."""
    nodes: List[Node]
    edges: List[Edge]
    inputs: Dict[str, Any] = Field(default_factory=dict)


class ExecutionResponse(BaseModel):
    """Response from workflow execution."""
    success: bool
    executionId: str
    nodeResults: Dict[str, NodeExecutionResult] = Field(default_factory=dict)
    finalOutputs: Dict[str, Any] = Field(default_factory=dict)
    error: Optional[str] = None
    startTime: datetime
    endTime: Optional[datetime] = None


class WorkflowSaveRequest(BaseModel):
    """Request to save a workflow."""
    name: str
    description: str = ""
    nodes: List[Node]
    edges: List[Edge]


class WorkflowListItem(BaseModel):
    """Summary of a saved workflow for listing."""
    id: str
    name: str
    description: str
    nodeCount: int
    edgeCount: int
    createdAt: Optional[datetime] = None
    updatedAt: Optional[datetime] = None


class ExecutionLogMessage(BaseModel):
    """Real-time log message during execution."""
    executionId: str
    nodeId: str
    status: NodeStatus
    message: str
    timestamp: datetime
    output: Optional[Any] = None

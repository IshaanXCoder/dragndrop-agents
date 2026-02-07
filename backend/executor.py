
import uuid
import asyncio
import logging
from datetime import datetime
from typing import Dict, List, Any, Optional, Callable
from collections import defaultdict, deque

try:
    from .models import (
        Node, Edge, NodeStatus, NodeExecutionResult, 
        ExecutionRequest, ExecutionResponse, ExecutionLogMessage
    )
    from .agents import registry
except ImportError:
    from models import (
        Node, Edge, NodeStatus, NodeExecutionResult, 
        ExecutionRequest, ExecutionResponse, ExecutionLogMessage
    )
    from agents import registry

logger = logging.getLogger(__name__)


class WorkflowExecutor:
    """
    Workflow Execution Engine.
    
    Architecture:
    - Topological sort to determine execution order
    - Async execution of each node
    - State propagation between connected nodes
    - Error handling with graceful degradation
    - Real-time status updates via callbacks
    
    Workflow execution flow:
    1. Build execution graph from nodes and edges
    2. Topologically sort nodes for correct dependency order
    3. Execute each node in order, collecting outputs
    4. Pass outputs to downstream nodes via edge connections
    5. Collect final outputs from output nodes
    """
    
    def __init__(self, log_callback: Optional[Callable[[ExecutionLogMessage], None]] = None):
        """
        Initialize the executor.
        
        Args:
            log_callback: Optional callback for real-time log messages
        """
        self.log_callback = log_callback
        self.execution_id: str = ""
        self.node_results: Dict[str, NodeExecutionResult] = {}
        self.node_outputs: Dict[str, Dict[str, Any]] = {}  # node_id -> {handle: value}
        self.context: Dict[str, Any] = {}
    
    def _emit_log(self, node_id: str, status: NodeStatus, message: str, output: Any = None):
        """Emit a log message via callback."""
        if self.log_callback:
            log_msg = ExecutionLogMessage(
                executionId=self.execution_id,
                nodeId=node_id,
                status=status,
                message=message,
                timestamp=datetime.utcnow(),
                output=output
            )
            self.log_callback(log_msg)
        logger.info(f"[{node_id}] {status}: {message}")
    
    def _build_graph(self, nodes: List[Node], edges: List[Edge]) -> Dict[str, List[str]]:
        """
        Build adjacency list from edges.
        
        Returns:
            Dictionary mapping source node ID to list of target node IDs
        """
        graph = defaultdict(list)
        for node in nodes:
            graph[node.id] = []  # Ensure all nodes are in graph
        
        for edge in edges:
            graph[edge.source.split("-")[0]].append(edge.target.split("-")[0])
        
        return dict(graph)
    
    def _topological_sort(self, nodes: List[Node], edges: List[Edge]) -> List[str]:
        """
        Topologically sort nodes using Kahn's algorithm.
        
        Returns:
            List of node IDs in execution order
        """
        node_ids = {node.id for node in nodes}
        
        in_degree = {node_id: 0 for node_id in node_ids}
        graph = defaultdict(list)
        
        for edge in edges:
            source_node = edge.source.split("-")[0] if "-" in edge.source else edge.source
            target_node = edge.target.split("-")[0] if "-" in edge.target else edge.target
            
            actual_source = next((n.id for n in nodes if n.id == edge.source or n.id.startswith(source_node) or edge.source.startswith(n.id)), edge.source)
            actual_target = next((n.id for n in nodes if n.id == edge.target or n.id.startswith(target_node) or edge.target.startswith(n.id)), edge.target)
            
            if actual_source in node_ids and actual_target in node_ids:
                graph[actual_source].append(actual_target)
                in_degree[actual_target] += 1
        
        queue = deque([node_id for node_id in node_ids if in_degree[node_id] == 0])
        sorted_nodes = []
        
        while queue:
            node_id = queue.popleft()
            sorted_nodes.append(node_id)
            
            for neighbor in graph[node_id]:
                in_degree[neighbor] -= 1
                if in_degree[neighbor] == 0:
                    queue.append(neighbor)
        
        if len(sorted_nodes) != len(node_ids):
            raise ValueError("Workflow contains cycles - cannot execute")
        
        return sorted_nodes
    
    def _get_node_inputs(self, node: Node, edges: List[Edge]) -> Dict[str, Any]:
        """
        Collect inputs for a node from upstream node outputs.
        
        Args:
            node: The target node
            edges: All workflow edges
        
        Returns:
            Dictionary of inputs keyed by target handle name
        """
        inputs = {}
        
        for edge in edges:
            target_id = edge.target
            target_node_id = target_id.split("-")[0] if "-" in target_id else target_id
            
            if not (target_id == node.id or target_id.startswith(f"{node.id}-") or node.id.startswith(target_node_id)):
                continue
            
            source_id = edge.source
            source_node_id = source_id.split("-")[0] if "-" in source_id else source_id
            
            source_handle = edge.sourceHandle or "output"
            if "-" in source_id:
                source_handle = source_id.split("-", 1)[1]
            
            for output_node_id, outputs in self.node_outputs.items():
                if output_node_id.startswith(source_node_id) or source_id.startswith(output_node_id):
                    if source_handle in outputs:
                        value = outputs[source_handle]
                    elif outputs:
                        value = list(outputs.values())[0]
                    else:
                        continue
                    
                    target_handle = edge.targetHandle or "input"
                    if "-" in target_id:
                        target_handle = target_id.split("-", 1)[1]
                    
                    inputs[target_handle] = value
                    
                    if "input" not in inputs:
                        inputs["input"] = value
                    if "value" not in inputs:
                        inputs["value"] = value
        
        return inputs
    
    async def execute(self, request: ExecutionRequest) -> ExecutionResponse:
        """
        Execute a complete workflow.
        
        Args:
            request: The execution request with nodes, edges, and inputs
        
        Returns:
            ExecutionResponse with results and outputs
        """
        self.execution_id = str(uuid.uuid4())
        self.node_results = {}
        self.node_outputs = {}
        self.context = {
            "runtime_inputs": request.inputs,
            "final_outputs": {},
        }
        
        start_time = datetime.utcnow()
        
        self._emit_log("system", NodeStatus.RUNNING, f"Starting workflow execution: {self.execution_id}")
        
        try:
            execution_order = self._topological_sort(request.nodes, request.edges)
            self._emit_log("system", NodeStatus.RUNNING, f"Execution order: {execution_order}")
            
            node_map = {node.id: node for node in request.nodes}
            
            for node_id in execution_order:
                node = node_map.get(node_id)
                if not node:
                    continue
                
                await self._execute_node(node, request.edges)
            
            final_outputs = self.context.get("final_outputs", {})
            
            for node in request.nodes:
                if node.type == "customOutput":
                    if node.id in self.node_outputs:
                        output_name = node.data.outputName or node.id
                        outputs = self.node_outputs[node.id]
                        if outputs:
                            final_outputs[output_name] = list(outputs.values())[0]
            
            self._emit_log("system", NodeStatus.COMPLETED, "Workflow execution completed successfully")
            
            return ExecutionResponse(
                success=True,
                executionId=self.execution_id,
                nodeResults=self.node_results,
                finalOutputs=final_outputs,
                startTime=start_time,
                endTime=datetime.utcnow(),
            )
            
        except Exception as e:
            logger.exception("Workflow execution failed")
            self._emit_log("system", NodeStatus.ERROR, f"Workflow execution failed: {str(e)}")
            
            return ExecutionResponse(
                success=False,
                executionId=self.execution_id,
                nodeResults=self.node_results,
                error=str(e),
                startTime=start_time,
                endTime=datetime.utcnow(),
            )
    async def _execute_node(self, node: Node, edges: List[Edge]) -> None:
        """
        Execute a single node.
        
        Args:
            node: The node to execute
            edges: All workflow edges (for input collection)
        """
        node_id = node.id
        start_time = datetime.utcnow()
        logs = []
        
        self._emit_log(node_id, NodeStatus.RUNNING, f"Executing {node.type} node")
        
        result = NodeExecutionResult(
            nodeId=node_id,
            status=NodeStatus.RUNNING,
            startTime=start_time,
            logs=logs,
        )
        self.node_results[node_id] = result
        
        try:
            agent = registry.get(node.type)
            if not agent:
                raise ValueError(f"No agent registered for node type: {node.type}")
            
            inputs = self._get_node_inputs(node, edges)
            logs.append(f"Inputs: {list(inputs.keys())}")
            
            self.context["node_outputs"] = self.node_outputs
            
            config = node.data.model_dump() if hasattr(node.data, 'model_dump') else dict(node.data)
            outputs = await agent.execute(node_id, config, inputs, self.context)
            
            self.node_outputs[node_id] = outputs
            self.context["node_outputs"] = self.node_outputs
            result.output = outputs
            result.endTime = datetime.utcnow()
            logs.append(f"Outputs: {list(outputs.keys())}")
            
            self._emit_log(node_id, NodeStatus.COMPLETED, f"Node completed with outputs: {list(outputs.keys())}", outputs)
            
        except Exception as e:
            result.status = NodeStatus.ERROR
            result.error = str(e)
            result.endTime = datetime.utcnow()
            logs.append(f"Error: {str(e)}")
            
            self._emit_log(node_id, NodeStatus.ERROR, f"Node failed: {str(e)}")
            
            raise


def create_executor(log_callback: Optional[Callable[[ExecutionLogMessage], None]] = None) -> WorkflowExecutor:
    """Create a new workflow executor instance."""
    return WorkflowExecutor(log_callback=log_callback)

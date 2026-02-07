
from abc import ABC, abstractmethod
from typing import Dict, Any, List
import logging

logger = logging.getLogger(__name__)


class BaseAgent(ABC):
    """
    Abstract base class for all workflow agents.
    
    Architecture Decision:
    - All agents implement this interface for uniformity
    - Async execution for non-blocking workflow processing
    - Agents receive inputs from upstream nodes and return outputs
    - Each agent type handles its specific node configuration
    
    To add a new agent:
    1. Create a new file in agents/ directory
    2. Subclass BaseAgent
    3. Implement execute() method
    4. Register in agents/__init__.py
    """
    
    node_type: str = ""
    
    def __init__(self):
        self.logger = logging.getLogger(self.__class__.__name__)
    
    @abstractmethod
    async def execute(
        self, 
        node_id: str,
        config: Dict[str, Any], 
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Execute the agent's logic.
        
        Args:
            node_id: Unique identifier of the node
            config: Node configuration from the frontend (data field)
            inputs: Outputs from upstream nodes mapped by handle
            context: Global execution context (can store shared state)
        
        Returns:
            Dictionary of outputs keyed by output handle name
        """
        pass
    
    def log(self, message: str) -> None:
        """Log a message during execution."""
        self.logger.info(f"[{self.node_type}] {message}")
    
    def get_input(self, inputs: Dict[str, Any], handle: str, default: Any = None) -> Any:
        """
        Get input from a specific handle.
        
        Args:
            inputs: All inputs to this node
            handle: The handle name to get
            default: Default value if not found
        
        Returns:
            The input value or default
        """
        return inputs.get(handle, default)
    
    def resolve_template(self, template: str, inputs: Dict[str, Any]) -> str:
        """
        Resolve {{variable}} placeholders in a template string.
        
        Args:
            template: String with {{variable}} placeholders
            inputs: Dictionary of available values
        
        Returns:
            Resolved string with placeholders replaced
        """
        if not template:
            return ""
        
        result = template
        for key, value in inputs.items():
            placeholder = f"{{{{{key}}}}}"
            if placeholder in result:
                result = result.replace(placeholder, str(value))
        
        return result

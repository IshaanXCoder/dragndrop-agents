
from typing import Dict, Any
from .base import BaseAgent

try:
    from ..config import config
except ImportError:
    from config import config


class InputAgent(BaseAgent):
    """
    Input Agent.
    
    Acts as an entry point for data into the workflow.
    Configuration:
    - inputName: Name of the input field
    - inputType: Type of input (Text, File)
    - inputValue: Static value for testing/execution
    """
    
    node_type = "customInput"
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Execute input node.
        
        Returns:
            {"value": input_value}
        """
        self.log(f"Executing Input node {node_id}")
        
        input_name = config_data.get("inputName")
        runtime_inputs = context.get("runtime_inputs", {})
        
        val = None
        
        if input_name and input_name in runtime_inputs:
            val = runtime_inputs[input_name]
            self.log(f"Used runtime input '{input_name}'")
        
        if val is None:
            val = config_data.get("inputValue")
            if val is not None:
                self.log("Used static configuration value")
            
        if val is None and "input" in inputs:
            val = inputs["input"]
        
        if val is not None:
            safe_val = str(val)[:50] + "..." if len(str(val)) > 50 else str(val)
            self.log(f"Input value: {safe_val}")
        else:
            self.log("Warning: No input value found")
            
        result = {"value": val}
        
        input_type = config_data.get("inputType", "Text")
        if input_type == "File":
            result["file"] = val
        else:
            result["text"] = val
            
        return result

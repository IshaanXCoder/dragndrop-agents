
from typing import Dict, Any

from .base import BaseAgent


class TextAgent(BaseAgent):
    """
    Text Agent - Transforms and templates text.
    
    Handles the following node configuration:
    - text: Template string with {{variable}} placeholders
    
    Input handles:
    - (any): Any input handle can provide values for template resolution
    
    Output handles:
    - output: The resolved text
    """
    
    node_type = "text"
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Resolve template variables and output text.
        
        Returns:
            {"output": resolved_text}
        """
        self.log(f"Processing text node {node_id}")
        
        template = config_data.get("text", "")
        
        template_vars = {}
        for key, value in inputs.items():
            if isinstance(value, str):
                template_vars[key] = value
            else:
                template_vars[key] = str(value)
        
            first_value = list(inputs.values())[0]
            template_vars["input"] = str(first_value) if first_value else ""
            
        if "node_outputs" in context:
            for n_id, outputs in context["node_outputs"].items():
                if isinstance(outputs, dict):
                    for key, val in outputs.items():
                        template_vars[f"{n_id}.{key}"] = str(val)
        
        resolved = self.resolve_template(template, template_vars)
        
        self.log(f"Resolved text: {resolved[:100]}")
        
        return {"output": resolved}

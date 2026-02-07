
from typing import Dict, Any

from .base import BaseAgent


class OutputAgent(BaseAgent):
    """
    Output Agent - Collects workflow results.
    
    Handles the following node configuration:
    - outputName: Name identifier for this output
    - outputType: Type of output (Text, Image)
    - outputValue: Template for output (supports {{variable}})
    
    Input handles:
    - value: The value to output (from upstream nodes)
    
    This agent doesn't have output handles since it's a terminal node.
    The output value is stored in the execution context for retrieval.
    """
    
    node_type = "customOutput"
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Collect and format the output value.
        
        Returns:
            {"output": formatted_output_value}
        """
        self.log(f"Collecting output from {node_id}")
        
        output_name = config_data.get("outputName", node_id)
        output_template = config_data.get("outputValue", "")
        
        input_value = inputs.get("value", "")
        
        if output_template:
            template_vars = {
                "value": input_value,
                "input": input_value,
                **{k: v for k, v in inputs.items() if isinstance(v, str)}
            }
            output_value = self.resolve_template(output_template, template_vars)
        else:
            output_value = input_value
        
        self.log(f"Output '{output_name}': {str(output_value)[:100]}")
        
        if "final_outputs" not in context:
            context["final_outputs"] = {}
        context["final_outputs"][output_name] = output_value
        
        return {"output": output_value}

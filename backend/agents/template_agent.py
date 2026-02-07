
from typing import Dict, Any
import re

from .base import BaseAgent


class TemplateAgent(BaseAgent):
    """
    Template Agent - Advanced template rendering.
    
    Handles the following node configuration:
    - template: Template string with {{variable}} placeholders
    
    Input handles:
    - (any): Variables for template substitution
    
    Output handles:
    - output: Rendered template
    """
    
    node_type = "template"
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Render template with variables.
        
        Returns:
            {"output": rendered_template}
        """
        template = config_data.get("template", "")
        
        self.log(f"Rendering template with {len(inputs)} variables")
        
        template_vars = {}
        
        for key, value in inputs.items():
            template_vars[key] = str(value) if value is not None else ""
        
        if inputs:
            first_value = list(inputs.values())[0]
            template_vars["input"] = str(first_value) if first_value else ""
        
        result = template
        pattern = r'\{\{(\w+)\}\}'
        
        def replace_var(match):
            var_name = match.group(1)
            return template_vars.get(var_name, match.group(0))
        
        result = re.sub(pattern, replace_var, result)
        
        self.log(f"Rendered: {result[:100]}")
        
        return {"output": result}

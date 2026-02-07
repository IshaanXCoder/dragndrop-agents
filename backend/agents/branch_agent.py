
from typing import Dict, Any

from .base import BaseAgent


class BranchAgent(BaseAgent):
    """
    Branch Agent - Conditional branching based on conditions.
    
    Handles the following node configuration:
    - condition: JavaScript-like expression (e.g., "input > 10", "input === 'yes'")
    
    Input handles:
    - value: Value to evaluate
    
    Output handles:
    - true: Output when condition is true
    - false: Output when condition is false
    """
    
    node_type = "branch"
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Evaluate condition and route to appropriate output.
        
        Returns:
            {"true": value, "false": None} or {"true": None, "false": value}
        """
        condition_expr = config_data.get("condition", "true")
        input_value = inputs.get("value", inputs.get("input", ""))
        
        self.log(f"Evaluating condition: {condition_expr}")
        
        condition = condition_expr.replace("===", "==").replace("!==", "!=")
        condition = condition.replace("&&", " and ").replace("||", " or ")
        condition = condition.replace("!", " not ").replace("  not =", "!=")
        
        eval_context = {
            "input": input_value,
            "value": input_value,
            "true": True,
            "false": False,
            "null": None,
            **{k: v for k, v in inputs.items()}
        }
        
        try:
            result = eval(condition, {"__builtins__": {}}, eval_context)
            result = bool(result)
        except Exception as e:
            self.log(f"Condition evaluation failed: {str(e)}, defaulting to True")
            result = True
        
        self.log(f"Condition result: {result}")
        
        if result:
            return {"true": input_value, "false": None}
        else:
            return {"true": None, "false": input_value}

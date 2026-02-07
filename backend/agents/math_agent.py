
from typing import Dict, Any
import operator

from .base import BaseAgent


class MathAgent(BaseAgent):
    """
    Math Agent - Performs mathematical operations.
    
    Handles the following node configuration:
    - operation: add, subtract, multiply, divide, modulo, power
    - operandA: First operand (supports {{variable}})
    - operandB: Second operand (supports {{variable}})
    
    Input handles:
    - a: Override first operand
    - b: Override second operand
    
    Output handles:
    - result: Calculation result
    """
    
    node_type = "math"
    
    OPERATIONS = {
        "add": operator.add,
        "subtract": operator.sub,
        "multiply": operator.mul,
        "divide": operator.truediv,
        "modulo": operator.mod,
        "power": operator.pow,
    }
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Perform mathematical operation.
        
        Returns:
            {"result": calculation_result}
        """
        operation = config_data.get("operation", "add").lower()
        
        a_str = inputs.get("a") or config_data.get("operandA", "0")
        b_str = inputs.get("b") or config_data.get("operandB", "0")
        
        a_str = self.resolve_template(str(a_str), inputs)
        b_str = self.resolve_template(str(b_str), inputs)
        
        try:
            a = float(a_str)
            b = float(b_str)
        except ValueError as e:
            raise ValueError(f"Invalid number: {str(e)}")
        
        if operation not in self.OPERATIONS:
            raise ValueError(f"Unknown operation: {operation}")
        
        if operation == "divide" and b == 0:
            raise ValueError("Division by zero")
        
        op_func = self.OPERATIONS[operation]
        result = op_func(a, b)
        
        self.log(f"{a} {operation} {b} = {result}")
        
        return {"result": result}


import asyncio
from typing import Dict, Any

from .base import BaseAgent


class DelayAgent(BaseAgent):
    """
    Delay Agent - Introduces a timed delay in the workflow.
    
    Handles the following node configuration:
    - delay: Delay in milliseconds (default: 1000)
    
    Input handles:
    - value: Pass-through value
    
    Output handles:
    - output: Same as input (after delay)
    """
    
    node_type = "delay"
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Delay execution and pass through input.
        
        Returns:
            {"output": input_value}
        """
        delay_ms = int(config_data.get("delay", 1000))
        delay_sec = delay_ms / 1000.0
        
        self.log(f"Delaying for {delay_sec}s")
        
        await asyncio.sleep(delay_sec)
        
        input_value = inputs.get("value", inputs.get("input", ""))
        
        self.log(f"Delay complete, passing through: {str(input_value)[:50]}")
        
        return {"output": input_value}

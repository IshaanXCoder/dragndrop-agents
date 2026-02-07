
import httpx
from typing import Dict, Any
import json

from .base import BaseAgent


class HttpAgent(BaseAgent):
    """
    HTTP Agent - Makes HTTP requests to external APIs.
    
    Handles the following node configuration:
    - url: Target URL (supports {{variable}} substitution)
    - method: HTTP method (GET, POST, PUT, DELETE)
    - headers: Request headers as JSON object
    - body: Request body (for POST/PUT)
    
    Input handles:
    - url: Override URL from upstream
    - body: Override body from upstream
    
    Output handles:
    - response: Response body (parsed as JSON if possible)
    - status: HTTP status code
    """
    
    node_type = "http"
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Execute HTTP request.
        
        Returns:
            {"response": response_data, "status": status_code}
        """
        url = inputs.get("url") or config_data.get("url", "")
        url = self.resolve_template(url, inputs)
        
        method = config_data.get("method", "GET").upper()
        headers = config_data.get("headers", {})
        body = inputs.get("body") or config_data.get("body", "")
        body = self.resolve_template(body, inputs) if body else None
        
        self.log(f"Making {method} request to {url}")
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                if method == "GET":
                    response = await client.get(url, headers=headers)
                elif method == "POST":
                    response = await client.post(url, headers=headers, content=body)
                elif method == "PUT":
                    response = await client.put(url, headers=headers, content=body)
                elif method == "DELETE":
                    response = await client.delete(url, headers=headers)
                else:
                    raise ValueError(f"Unsupported HTTP method: {method}")
                
                try:
                    response_data = response.json()
                except json.JSONDecodeError:
                    response_data = response.text
                
                self.log(f"Response status: {response.status_code}")
                
                return {
                    "response": response_data,
                    "status": response.status_code
                }
                
        except Exception as e:
            self.log(f"HTTP request failed: {str(e)}")
            raise RuntimeError(f"HTTP request failed: {str(e)}")

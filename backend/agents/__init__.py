
"""
Agents Module - Pluggable AI Agent Framework

This module provides a modular architecture for workflow agents.
Each agent handles a specific node type and implements the BaseAgent interface.

Architecture:
- BaseAgent: Abstract interface all agents implement
- AgentRegistry: Central lookup for agent implementations
- Individual Agents: LLM, Input, Output, Text, Delay, HTTP, Math, Branch, Template

To add a new agent:
1. Create a new file: agents/my_agent.py
2. Subclass BaseAgent and set node_type
3. Implement the execute() method
4. Register in this file's AGENT_CLASSES list
"""

from typing import Dict, Type, Optional

from .base import BaseAgent
from .llm_agent import LLMAgent
from .input_agent import InputAgent
from .output_agent import OutputAgent
from .text_agent import TextAgent
from .delay_agent import DelayAgent
from .http_agent import HttpAgent
from .math_agent import MathAgent
from .branch_agent import BranchAgent
from .template_agent import TemplateAgent


AGENT_CLASSES: list[Type[BaseAgent]] = [
    LLMAgent,
    InputAgent,
    OutputAgent,
    TextAgent,
    DelayAgent,
    HttpAgent,
    MathAgent,
    BranchAgent,
    TemplateAgent,
]


class AgentRegistry:
    """
    Registry for looking up agent implementations by node type.
    
    Usage:
        registry = AgentRegistry()
        agent = registry.get("llm")
        result = await agent.execute(node_id, config, inputs, context)
    """
    
    def __init__(self):
        self._agents: Dict[str, BaseAgent] = {}
        self._register_all()
    
    def _register_all(self) -> None:
        """Register all known agent types."""
        for agent_class in AGENT_CLASSES:
            agent = agent_class()
            self._agents[agent.node_type] = agent
    
    def get(self, node_type: str) -> Optional[BaseAgent]:
        """
        Get an agent instance by node type.
        
        Args:
            node_type: The type of node (e.g., "llm", "customInput")
        
        Returns:
            The agent instance or None if not found
        """
        return self._agents.get(node_type)
    
    def register(self, agent: BaseAgent) -> None:
        """
        Register a custom agent.
        
        Args:
            agent: The agent instance to register
        """
        self._agents[agent.node_type] = agent
    
    def list_types(self) -> list[str]:
        """Get list of all registered node types."""
        return list(self._agents.keys())


registry = AgentRegistry()


__all__ = [
    "BaseAgent",
    "AgentRegistry",
    "registry",
    "LLMAgent",
    "InputAgent",
    "OutputAgent",
    "TextAgent",
    "DelayAgent",
    "HttpAgent",
    "MathAgent",
    "BranchAgent",
    "TemplateAgent",
]

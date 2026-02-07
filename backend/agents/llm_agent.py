
from typing import Dict, Any
import google.generativeai as genai

from .base import BaseAgent

try:
    from ..config import config
except ImportError:
    from config import config


class LLMAgent(BaseAgent):
    """
    LLM Agent powered by Google's Gemini API.
    
    Handles the following node configuration:
    - model: Model name (defaults to gemini-2.5-flash)
    - temperature: Creativity setting (0-1)
    - maxTokens: Maximum output tokens
    - systemPrompt: System instructions
    - userPrompt: User message template with {{variable}} support
    
    Input handles:
    - system: Override system prompt from upstream
    - prompt: User input to include in the prompt
    
    Output handles:
    - response: Generated text from the LLM
    """
    
    node_type = "llm"
    
    def __init__(self):
        super().__init__()
        genai.configure(api_key=config.GEMINI_API_KEY)
    
    async def execute(
        self,
        node_id: str,
        config_data: Dict[str, Any],
        inputs: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Execute text generation using Gemini.
        
        Returns:
            {"response": generated_text}
        """
        self.log(f"Executing LLM node {node_id}")
        
        model_name = config_data.get("model") or "gemini-2.5-flash"
        
        try:
            temp_val = config_data.get("temperature")
            temperature = float(temp_val) if temp_val is not None else 0.7
        except (ValueError, TypeError):
            temperature = 0.7
            
        try:
            tokens_val = config_data.get("maxTokens")
            max_tokens = int(tokens_val) if tokens_val is not None else 1000
        except (ValueError, TypeError):
            max_tokens = 1000
        
        system_prompt = inputs.get("system") or config_data.get("systemPrompt", "")
        user_prompt_template = config_data.get("userPrompt", "")
        
        prompt_input = inputs.get("prompt", "")
        
        template_vars = {
            "input": prompt_input,
            **{k: v for k, v in inputs.items() if isinstance(v, str)}
        }
        
        if "node_outputs" in context:
            for n_id, outputs in context["node_outputs"].items():
                if isinstance(outputs, dict):
                    for key, val in outputs.items():
                        template_vars[f"{n_id}.{key}"] = val
        
        user_prompt = self.resolve_template(user_prompt_template, template_vars)
        
        if (not user_prompt or user_prompt == user_prompt_template) and prompt_input:
            if not user_prompt:
                 user_prompt = str(prompt_input)
            elif "{{" in user_prompt_template and user_prompt == user_prompt_template:
                 pass
        
        if not user_prompt and prompt_input:
            user_prompt = str(prompt_input)
        
        self.log(f"System prompt: {system_prompt[:100]}..." if len(system_prompt) > 100 else f"System prompt: {system_prompt}")
        self.log(f"User prompt: {user_prompt[:100]}..." if len(user_prompt) > 100 else f"User prompt: {user_prompt}")
        
        model_mapping = {
            "gpt-4": "gemini-2.5-flash",
            "gpt-3.5-turbo": "gemini-2.5-flash",
            "gpt-4-turbo": "gemini-2.5-flash",
            "claude-3-opus": "gemini-2.5-flash",
            "claude-3-sonnet": "gemini-2.5-flash",
            "gemini-1.5-pro": "gemini-1.5-pro", # Keep pro if explicitly selected
            "gemini-2.5-flash": "gemini-2.5-flash",
        }
        
        actual_model = model_mapping.get(model_name, "gemini-2.5-flash")
        
        try:
            model = genai.GenerativeModel(
                model_name=actual_model,
                generation_config=genai.types.GenerationConfig(
                    temperature=temperature,
                    max_output_tokens=max_tokens,
                ),
                system_instruction=system_prompt if system_prompt else None,
            )
            
            response = model.generate_content(user_prompt)
            generated_text = response.text
            
            self.log(f"Generated {len(generated_text)} characters")
            
            return {"response": generated_text}
            
        except Exception as e:
            self.log(f"Error generating response: {str(e)}")
            raise RuntimeError(f"LLM generation failed: {str(e)}")

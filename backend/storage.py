
import json
import uuid
from pathlib import Path
from typing import List, Optional
from datetime import datetime

try:
    from .config import config
    from .models import Workflow, WorkflowListItem
except ImportError:
    from config import config
    from models import Workflow, WorkflowListItem


class WorkflowStorage:
    """
    JSON file-based workflow persistence.
    
    Architecture Decision:
    - Uses simple JSON files for easy debugging and portability
    - Workflows are stored in backend/workflows/ directory
    - Each workflow has a unique UUID identifier
    - Can be easily replaced with database storage later
    """
    
    def __init__(self, storage_dir: Optional[Path] = None):
        self.storage_dir = storage_dir or config.WORKFLOWS_DIR
        self.storage_dir.mkdir(parents=True, exist_ok=True)
    
    def _get_workflow_path(self, workflow_id: str) -> Path:
        """Get the file path for a workflow."""
        return self.storage_dir / f"{workflow_id}.json"
    
    def save(self, workflow: Workflow) -> str:
        """
        Save a workflow to storage.
        
        Returns:
            The workflow ID
        """
        if not workflow.id:
            workflow.id = str(uuid.uuid4())
        
        now = datetime.utcnow()
        if not workflow.createdAt:
            workflow.createdAt = now
        workflow.updatedAt = now
        
        path = self._get_workflow_path(workflow.id)
        with open(path, "w") as f:
            json.dump(workflow.model_dump(mode="json"), f, indent=2, default=str)
        
        return workflow.id
    
    def load(self, workflow_id: str) -> Optional[Workflow]:
        """
        Load a workflow from storage.
        
        Returns:
            The workflow or None if not found
        """
        path = self._get_workflow_path(workflow_id)
        if not path.exists():
            return None
        
        with open(path, "r") as f:
            data = json.load(f)
        
        return Workflow(**data)
    
    def delete(self, workflow_id: str) -> bool:
        """
        Delete a workflow from storage.
        
        Returns:
            True if deleted, False if not found
        """
        path = self._get_workflow_path(workflow_id)
        if path.exists():
            path.unlink()
            return True
        return False
    
    def list_all(self) -> List[WorkflowListItem]:
        """
        List all saved workflows.
        
        Returns:
            List of workflow summaries
        """
        workflows = []
        
        for path in self.storage_dir.glob("*.json"):
            try:
                with open(path, "r") as f:
                    data = json.load(f)
                
                workflows.append(WorkflowListItem(
                    id=data.get("id", path.stem),
                    name=data.get("name", "Untitled"),
                    description=data.get("description", ""),
                    nodeCount=len(data.get("nodes", [])),
                    edgeCount=len(data.get("edges", [])),
                    createdAt=data.get("createdAt"),
                    updatedAt=data.get("updatedAt"),
                ))
            except (json.JSONDecodeError, KeyError):
                continue
        
        workflows.sort(key=lambda w: w.updatedAt or datetime.min, reverse=True)
        return workflows


storage = WorkflowStorage()

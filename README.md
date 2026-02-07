# Agentic Workflow Application

A full-stack visual workflow automation platform similar to n8n, featuring drag-and-drop AI agents.


## Features

- **Visual Workflow Builder**: Drag-and-drop interface with React Flow
- **Modular Architecture**: Easily extensible with pluggable agents
- **Real-Time Execution**: Live status updates and logs
- **Workflow Persistence**: Save and load workflows

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Python 3.10+
- Gemini API Key (already configured in `.env`)

### Backend Setup

```bash
cd backend

python -m venv venv
source venv/bin/activate 

pip install -r requirements.txt

uvicorn main:app --reload --port 8000
```

The backend will be available at `http://localhost:8000`

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

The frontend will be available at `http://localhost:3000`


### Workflow Persistence

- `POST /workflows` - Save a workflow
- `GET /workflows` - List all workflows
- `GET /workflows/{id}` - Load a specific workflow
- `DELETE /workflows/{id}` - Delete a workflow

## License

MIT License

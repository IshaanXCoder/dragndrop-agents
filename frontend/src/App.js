import { PipelineToolbar } from './toolbar';
import { PipelineUI } from './ui';
import { CommandPalette } from './components/CommandPalette';

function App() {
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <CommandPalette />
      <PipelineToolbar />
      <div className="flex-1 relative overflow-hidden">
        <PipelineUI />
      </div>
    </div>
  );
}

export default App;


import { useState } from 'react';
import { BaseNode, Position } from './BaseNode';

export const DelayNode = ({ id, data }) => {
  const [delayMs, setDelayMs] = useState(data?.delayMs || '1000');

  return (
    <BaseNode
      id={id}
      title="Delay"
      controls={[
        {
          type: 'text',
          label: 'Delay (ms)',
          value: delayMs,
          onChange: (e) => setDelayMs(e.target.value),
        },
      ]}
      handles={[
        {
          idSuffix: 'in',
          type: 'target',
          position: Position.Left,
        },
        {
          idSuffix: 'out',
          type: 'source',
          position: Position.Right,
        },
      ]}
    />
  );
};



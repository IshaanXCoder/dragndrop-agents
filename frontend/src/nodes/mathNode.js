
import { useState } from 'react';
import { BaseNode, Position } from './BaseNode';

export const MathNode = ({ id, data }) => {
  const [operation, setOperation] = useState(data?.operation || '+');

  return (
    <BaseNode
      id={id}
      title="Math"
      subtitle="Perform simple mathematical operations."
      controls={[
        {
          type: 'select',
          label: 'Operation',
          value: operation,
          onChange: (e) => setOperation(e.target.value),
          options: ['+', '-', '*', '/'],
        },
      ]}
      handles={[
        {
          idSuffix: 'a',
          type: 'target',
          position: Position.Left,
          style: { top: '35%' },
        },
        {
          idSuffix: 'b',
          type: 'target',
          position: Position.Left,
          style: { top: '65%' },
        },
        {
          idSuffix: 'result',
          type: 'source',
          position: Position.Right,
        },
      ]}
    />
  );
};



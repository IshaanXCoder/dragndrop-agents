
import { useState } from 'react';
import { BaseNode, Position } from './BaseNode';

export const HttpNode = ({ id, data }) => {
  const [url, setUrl] = useState(data?.url || '');
  const [method, setMethod] = useState(data?.method || 'GET');

  return (
    <BaseNode
      id={id}
      title="HTTP Request"
      controls={[
        {
          type: 'text',
          label: 'URL',
          value: url,
          onChange: (e) => setUrl(e.target.value),
        },
        {
          type: 'select',
          label: 'Method',
          value: method,
          onChange: (e) => setMethod(e.target.value),
          options: ['GET', 'POST', 'PUT', 'DELETE'],
        },
      ]}
      handles={[
        {
          idSuffix: 'input',
          type: 'target',
          position: Position.Left,
        },
        {
          idSuffix: 'response',
          type: 'source',
          position: Position.Right,
        },
      ]}
    />
  );
};



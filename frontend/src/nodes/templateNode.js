
import { useState } from 'react';
import { BaseNode, Position } from './BaseNode';

export const TemplateNode = ({ id, data }) => {
  const [template, setTemplate] = useState(data?.template || 'Hello, {{name}}');

  return (
    <BaseNode
      id={id}
      title="Template"
      controls={[
        {
          type: 'text',
          label: 'Template',
          value: template,
          onChange: (e) => setTemplate(e.target.value),
        },
      ]}
      handles={[
        {
          idSuffix: 'data',
          type: 'target',
          position: Position.Left,
        },
        {
          idSuffix: 'rendered',
          type: 'source',
          position: Position.Right,
        },
      ]}
    />
  );
};



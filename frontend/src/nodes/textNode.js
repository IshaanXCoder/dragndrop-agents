
import { useState, useEffect } from 'react';
import { BaseNode, Position } from './BaseNode';
import { useStore } from '../store';

export const TextNode = ({ id, data }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);
  const [currText, setCurrText] = useState(data?.text || '{{input}}');

  useEffect(() => {
    updateNodeField(id, 'text', currText);
  }, [id, currText, updateNodeField]);

  return (
    <BaseNode
      id={id}
      title="Text"
      subtitle="Transform or template your text."
      controls={[
        {
          type: 'text',
          label: 'Text',
          value: currText,
          onChange: (e) => setCurrText(e.target.value),
        },
      ]}
      handles={[
        {
          idSuffix: 'output',
          type: 'source',
          position: Position.Right,
        },
      ]}
    />
  );
};


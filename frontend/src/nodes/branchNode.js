
import { BaseNode, Position } from './BaseNode';

export const BranchNode = ({ id, data }) => {
  const body = (
    <>
      <div>
        <span>Branch</span>
      </div>
      <div style={{ fontSize: 12 }}>
        <span>Route based on condition.</span>
      </div>
    </>
  );

  return (
    <BaseNode
      id={id}
      title=""
      body={body}
      handles={[
        {
          idSuffix: 'condition',
          type: 'target',
          position: Position.Left,
        },
        {
          idSuffix: 'true',
          type: 'source',
          position: Position.Right,
          style: { top: '35%' },
        },
        {
          idSuffix: 'false',
          type: 'source',
          position: Position.Right,
          style: { top: '65%' },
        },
      ]}
    />
  );
};



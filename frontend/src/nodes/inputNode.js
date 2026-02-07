
import { useState, useEffect } from 'react';
import { BaseNode, Position } from './BaseNode';
import { useStore } from '../store';

export const InputNode = ({ id, data }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);

  const [currName, setCurrName] = useState(
    data?.inputName || id.replace('customInput-', 'input_')
  );
  const [inputType, setInputType] = useState(data?.inputType || 'Text');
  const [inputValue, setInputValue] = useState(data?.inputValue || '');

  useEffect(() => {
    updateNodeField(id, 'inputName', currName);
  }, [id, currName, updateNodeField]);

  useEffect(() => {
    updateNodeField(id, 'inputType', inputType);
  }, [id, inputType, updateNodeField]);

  useEffect(() => {
    updateNodeField(id, 'inputValue', inputValue);
  }, [id, inputValue, updateNodeField]);

  const renderField = ({ label, type = 'text', value, onChange, placeholder, options }) => {
    if (type === 'select') {
      return (
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
          <div className="flex items-center justify-between">
            <span>{label}</span>
            <span className="rounded-full bg-indigo-100 text-indigo-700 px-2 py-[2px] text-[10px] font-semibold">
              Dropdown
            </span>
          </div>
          <div className="relative">
            <select
              value={value}
              onChange={onChange}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            >
              {options?.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              ▾
            </span>
          </div>
        </label>
      );
    }

    return (
      <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
        <span>{label}</span>
        <input
          type="text"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
        />
      </label>
    );
  };

  return (
    <BaseNode
      id={id}
      title="Input"
      subtitle="Define workflow inputs or test values."
      icon={<span className="text-lg">a</span>}
      body={
        <div className="flex flex-col gap-3">
          {renderField({
            label: 'Field Name',
            value: currName,
            onChange: (e) => setCurrName(e.target.value),
            placeholder: 'e.g. user_question'
          })}

          {renderField({
            label: 'Test Value',
            value: inputValue,
            onChange: (e) => setInputValue(e.target.value),
            placeholder: 'Enter value for testing...'
          })}

          {renderField({
            label: 'Type',
            type: 'select',
            value: inputType,
            onChange: (e) => setInputType(e.target.value),
            options: ['Text', 'File'],
          })}
        </div>
      }
      handles={[
        {
          idSuffix: 'value',
          type: 'source',
          position: Position.Right,
        },
      ]}
    />
  );
};


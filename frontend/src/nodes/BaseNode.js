import { Handle, Position } from 'reactflow';
import { useStore } from '../store';


export const BaseNode = ({
  id,
  title,
  subtitle,
  icon,
  status = 'default',
  statusMessage,
  controls = [],
  handles = [],
  style = {},
  body = null,
}) => {
  const nodesCollapsed = useStore((s) => s.nodesCollapsed);
  const themeMode = useStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const isError = status === 'error';
  const isSuccess = status === 'success';
  
  const borderClass = isError 
    ? isDark ? 'border-red-600 bg-red-950/30' : 'border-red-300 bg-red-50/50'
    : isSuccess 
    ? isDark ? 'border-green-600 bg-green-950/30' : 'border-green-300 bg-green-50/50'
    : isDark ? 'border-slate-700 bg-slate-800' : 'border-indigo-200 bg-indigo-50/40';
    
  const headerBorder = isError 
    ? isDark ? 'border-red-800 bg-red-950/50' : 'border-red-100 bg-red-50'
    : isSuccess 
    ? isDark ? 'border-green-800 bg-green-950/50' : 'border-green-100 bg-green-50'
    : isDark ? 'border-slate-700 bg-slate-800' : 'border-indigo-100 bg-indigo-50';
    
  const badgeBg = isError 
    ? isDark ? 'bg-red-900 text-red-200' : 'bg-red-100 text-red-700'
    : isSuccess 
    ? isDark ? 'bg-green-900 text-green-200' : 'bg-green-100 text-green-700'
    : isDark ? 'bg-indigo-900 text-indigo-200' : 'bg-indigo-100 text-indigo-700';
    
  const handleColor = isError ? '#e11d48' : isSuccess ? '#10b981' : '#4f46e5';
  const textColor = isDark ? 'text-slate-200' : 'text-slate-900';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const bodyBg = isDark ? 'bg-slate-900' : 'bg-white';
  const inputBg = isDark ? 'bg-slate-950' : 'bg-slate-50';
  const inputBorder = isDark ? 'border-slate-700' : 'border-slate-200';
  const inputText = isDark ? 'text-slate-200' : 'text-slate-900';
  const iconBg = isDark ? 'bg-slate-700' : 'bg-white';

  return (
    <div
      className={`min-w-[320px] max-w-[380px] rounded-2xl border shadow-sm transition-all ${
        nodesCollapsed ? 'overflow-hidden' : ''
      } ${borderClass} ${textColor}`}
      style={style}
    >
      {title && (
        <div className={`flex items-center justify-between rounded-t-2xl border-b px-4 py-2.5 ${headerBorder}`}>
          <div className="flex items-center gap-2">
            <div className={`flex h-8 w-8 items-center justify-center rounded-md ${iconBg} text-indigo-400 shadow-sm`}>
              {icon || (
                <span className="text-lg leading-none font-semibold">
                  {title?.[0] || '?'}
                </span>
              )}
            </div>
            <div className="flex flex-col">
              <span className={`text-base font-semibold ${textColor}`}>
                {title}
              </span>
              {subtitle && (
                <span className={`text-xs ${textSecondary} leading-snug`}>
                  {subtitle}
                </span>
              )}
            </div>
          </div>

          <div className={`flex items-center gap-2 ${isDark ? 'text-slate-500' : 'text-slate-400'} text-xs`}>
            <button className={isDark ? 'hover:text-slate-300' : 'hover:text-slate-600'} type="button">
              ↗
            </button>
            <button className={isDark ? 'hover:text-slate-300' : 'hover:text-slate-600'} type="button">
              ⚙
            </button>
            <button className="hover:text-red-500" type="button">
              ✕
            </button>
          </div>
        </div>
      )}

      {!nodesCollapsed && (
        <div className={`flex flex-col gap-3 px-4 py-4 ${bodyBg} rounded-b-2xl`}>
        <div className="flex flex-col gap-3">
          {body
            ? body
            : controls.map((control, index) => {
                if (control.type === 'select') {
                return (
                  <label
                    key={index}
                      className={`flex flex-col gap-1 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{control.label}</span>
                        <span className={`rounded-full px-2 py-[2px] text-[10px] font-semibold ${badgeBg}`}>
                        Dropdown
                      </span>
                    </div>
                      <div className="relative">
                    <select
                      value={control.value}
                      onChange={control.onChange}
                          className={`w-full rounded-lg border ${inputBg} ${inputBorder} px-3 py-2 text-sm ${inputText} outline-none transition ${isDark ? 'focus:bg-slate-900 focus:ring-indigo-800' : 'focus:bg-white focus:ring-indigo-100'} focus:ring-2 ${
                            isError ? isDark ? 'border-red-600 focus:ring-red-900' : 'border-red-300 focus:ring-red-200' : isDark ? 'focus:border-indigo-600' : 'focus:border-indigo-400'
                          }`}
                    >
                      {control.options?.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                        <span className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                          ▾
                        </span>
                      </div>
                  </label>
                );
              }

              return (
                <label
                  key={index}
                    className={`flex flex-col gap-1 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                >
                  <span>{control.label}</span>
                  <input
                    type="text"
                    value={control.value}
                    onChange={control.onChange}
                      className={`w-full rounded-lg border ${inputBg} ${inputBorder} px-3 py-2 text-sm ${inputText} outline-none ${isDark ? 'placeholder:text-slate-600' : 'placeholder:text-slate-400'} transition ${isDark ? 'focus:bg-slate-900 focus:ring-indigo-800' : 'focus:bg-white focus:ring-indigo-100'} focus:ring-2 ${
                        isError ? isDark ? 'border-red-600 focus:ring-red-900' : 'border-red-300 focus:ring-red-200' : isDark ? 'focus:border-indigo-600' : 'focus:border-indigo-400'
                      }`}
                  />
                </label>
              );
              })}
      </div>

          {statusMessage && (
            <div className={`rounded-xl border px-3 py-2 text-sm ${
              isError 
                ? isDark ? 'border-red-800 bg-red-950/50 text-red-300' : 'border-red-200 bg-red-50 text-red-700'
                : isSuccess 
                ? isDark ? 'border-green-800 bg-green-950/50 text-green-300' : 'border-green-200 bg-green-50 text-green-700'
                : isDark ? 'border-indigo-800 bg-indigo-950/50 text-indigo-300' : 'border-indigo-100 bg-indigo-50 text-indigo-700'
            }`}>
              {statusMessage}
            </div>
          )}
        </div>
      )}

      {handles.map((handleConfig) => (
        <Handle
          key={handleConfig.idSuffix}
          type={handleConfig.type}
          position={handleConfig.position || Position.Right}
          id={`${id}-${handleConfig.idSuffix}`}
          style={{
            width: 12,
            height: 12,
            background: handleColor,
            border: `2px solid ${isDark ? '#1e293b' : '#ffffff'}`,
            ...handleConfig.style,
          }}
        />
      ))}
    </div>
  );
};

export { Position };



import { useEffect, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';

// A tiny notification system. Import { toast, confirmBox, promptBox } anywhere, no setup needed.
let state = { toasts: [], dialogs: [] };
let root = null;
let nextId = 1;
const listeners = new Set();
const update = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const snapshot = () => state;

function mount() {
  if (root) return;
  const el = document.createElement('div');
  document.body.appendChild(el);
  root = createRoot(el);
  root.render(<Host />);
}

function dismiss(id) { update({ toasts: state.toasts.filter((t) => t.id !== id) }); }

export function toast(message, type = 'success') {
  mount();
  const id = nextId++;
  update({ toasts: [...state.toasts, { id, message: String(message), type }] });
  setTimeout(() => dismiss(id), type === 'error' ? 5000 : 3000);
}

function open(config) {
  mount();
  return new Promise((resolve) => update({ dialogs: [...state.dialogs, { id: nextId++, ...config, resolve }] }));
}
function close(dialog, value) {
  update({ dialogs: state.dialogs.filter((d) => d.id !== dialog.id) });
  dialog.resolve(value);
}

// confirmBox({ title, message, confirmText, danger }) -> Promise<boolean>
export const confirmBox = (options) => open({ kind: 'confirm', ...options });
// promptBox({ title, message, placeholder, confirmText, multiline }) -> Promise<string | null>
export const promptBox = (options) => open({ kind: 'prompt', ...options });

const TONES = {
  success: { bar: 'bg-green-500', icon: 'bg-green-100 text-green-700', mark: '✓' },
  error: { bar: 'bg-red-500', icon: 'bg-red-100 text-red-700', mark: '!' },
  info: { bar: 'bg-violet-500', icon: 'bg-violet-100 text-violet-700', mark: 'i' },
};

const motion = '@keyframes ui-pop{from{opacity:0;transform:translateY(-8px) scale(.98)}to{opacity:1;transform:none}}.ui-pop{animation:ui-pop .18s ease-out}';
const fieldCls = 'box-border mt-4 w-full rounded-lg border border-solid border-slate-300 bg-white px-3 py-2.5 text-sm text-[#102a43] outline-none focus:border-violet-600';

function Dialog({ dialog }) {
  const prompt = dialog.kind === 'prompt';
  const [value, setValue] = useState(dialog.defaultValue || '');
  const cancel = () => close(dialog, prompt ? null : false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && cancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!prompt) return close(dialog, true);
    const text = value.trim();
    if (text) close(dialog, text);
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && cancel()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label={dialog.title}
        onSubmit={submit}
        className="ui-pop box-border w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_20px_50px_#0f172a40]"
      >
        <div className="flex items-start gap-4">
          <span className={`flex size-11 flex-none items-center justify-center rounded-full text-xl ${dialog.danger ? 'bg-red-100' : 'bg-violet-100'}`}>
            {dialog.danger ? '🗑️' : prompt ? '💬' : '❔'}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="m-0 text-lg font-bold text-[#102a43]">{dialog.title}</h3>
            {dialog.message && <p className="m-0 mt-1.5 break-words text-sm text-slate-600">{dialog.message}</p>}
          </div>
        </div>

        {prompt && (dialog.multiline
          ? <textarea
              autoFocus
              rows={4}
              maxLength={1000}
              value={value}
              placeholder={dialog.placeholder}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && submit(e)}
              className={`${fieldCls} resize-y`}
            />
          : <input
              autoFocus
              maxLength={100}
              value={value}
              placeholder={dialog.placeholder}
              onChange={(e) => setValue(e.target.value)}
              className={fieldCls}
            />)}

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={cancel}
            className="cursor-pointer rounded-lg border border-solid border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {dialog.cancelText || 'Cancel'}
          </button>
          <button
            autoFocus={!prompt}
            disabled={prompt && !value.trim()}
            className={`cursor-pointer rounded-lg border-0 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 ${dialog.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-violet-700 hover:bg-violet-800'}`}
          >
            {dialog.confirmText || (prompt ? 'Send' : 'Confirm')}
          </button>
        </div>
      </form>
    </div>
  );
}

function Host() {
  const { toasts, dialogs } = useSyncExternalStore(subscribe, snapshot);
  const dialog = dialogs[0];

  return (<>
    <style>{motion}</style>
    <div className="pointer-events-none fixed right-4 top-4 z-[10000] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2.5">
      {toasts.map((t) => {
        const tone = TONES[t.type] || TONES.info;
        return (
          <div
            key={t.id}
            role="status"
            className="ui-pop pointer-events-auto relative box-border flex items-start gap-3 overflow-hidden rounded-xl bg-white py-3 pl-5 pr-3 shadow-[0_10px_30px_#0f172a33]"
          >
            <span className={`absolute inset-y-0 left-0 w-1.5 ${tone.bar}`} />
            <span className={`flex size-6 flex-none items-center justify-center rounded-full text-sm font-bold ${tone.icon}`}>{tone.mark}</span>
            <p className="m-0 min-w-0 flex-1 break-words text-sm text-[#102a43]">{t.message}</p>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismiss(t.id)}
              className="cursor-pointer border-0 bg-transparent p-0 text-lg leading-none text-slate-400 hover:text-slate-700"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
    {dialog && <Dialog key={dialog.id} dialog={dialog} />}
  </>);
}
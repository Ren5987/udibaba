import { useLayoutEffect, useRef, useState } from 'react';

// Always 3 lines tall, so every card looks the same. "Read more" only appears when the text is longer.
export default function Description({ text }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => { if (!open) setLong(el.scrollHeight > el.clientHeight + 1); };
    check();
    const watcher = new ResizeObserver(check);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [text, open]);

  return (
    <div className="my-2">
      <p
        ref={ref}
        className={`m-0 min-h-[4.5rem] break-words text-sm leading-6 ${open ? 'whitespace-pre-line' : 'line-clamp-3'}`}
      >
        {text}
      </p>
      <div className="h-6">
        {long && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-violet-700 underline"
          >
            {open ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>
    </div>
  );
}
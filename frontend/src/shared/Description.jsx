import { useLayoutEffect, useRef, useState } from 'react';

export default function Description({ text }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !open) setLong(el.scrollHeight > el.clientHeight);
  }, [text, open]);

  if (!text) return null;

  return (
    <div>
      <p ref={ref} className={open ? '' : 'desc'}>{text}</p>
      {long && (
        <button type="button" className="link" onClick={() => setOpen(!open)}>
          {open ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
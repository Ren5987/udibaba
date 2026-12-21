import { useRef } from 'react';

// Hover anywhere on the image: it zooms in on exactly that spot and follows the cursor.
export default function ZoomImage({ src, alt = '', zoom = 2.4, className = '', onClick }) {
  const img = useRef(null);

  const point = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    img.current.style.transformOrigin = `${x}% ${y}%`;
  };
  const move = (e) => { point(e); img.current.style.transform = `scale(${zoom})`; };
  const leave = () => { img.current.style.transform = 'scale(1)'; };

  return (
    <div
      onMouseEnter={point}
      onMouseMove={move}
      onMouseLeave={leave}
      onClick={onClick}
      className={`cursor-zoom-in overflow-hidden ${className}`}
    >
      <img
        ref={img}
        src={src}
        alt={alt}
        draggable={false}
        className="block h-full w-full select-none object-contain transition-transform duration-200 ease-out"
      />
    </div>
  );
}
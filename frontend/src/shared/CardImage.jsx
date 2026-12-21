import { mediaOf } from './Gallery';

// "group" sits on the image box itself, so only hovering the image zooms it, not the rest of the card.
export default function CardImage({ product }) {
  const { images, videos } = mediaOf(product);
  return (
    <div className="group aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100">
      {images[0] ? (
        <img
          src={images[0]}
          alt={product.title}
          loading="lazy"
          className="block h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-110"
        />
      ) : videos[0] ? (
        <video
          src={`${videos[0]}#t=0.1`}
          muted
          preload="metadata"
          className="pointer-events-none block h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-110"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">No photo</div>
      )}
    </div>
  );
}
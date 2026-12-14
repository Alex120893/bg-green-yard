export function GalleryVideo({ src, label }: { src: string; label: string }) {
  const poster = `/images/gallery/video-posters/${src.split("/").pop()?.replace(/\.mp4$/, ".jpg")}`;
  return (
    <video
      className="h-full w-full object-contain"
      aria-label={label}
      poster={poster}
      controls
      playsInline
      preload="none"
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}

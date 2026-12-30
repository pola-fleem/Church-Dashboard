// The church logo in a white circle. At 90% the whole drawing and its lettering stay inside the circle;
// only the white corners of the picture are clipped. It stays white in both themes.
export default function Logo({ className = '', alt = '' }) {
  return (
    <span className={`grid aspect-square shrink-0 place-items-center overflow-hidden rounded-full bg-[#fff] ${className}`}>
      <img src="/logo.webp" alt={alt} width="720" height="720" className="size-[90%]" />
    </span>
  )
}

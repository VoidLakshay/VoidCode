// Rendered from the 3D model by scripts/meerkat3d/render.mjs, at exactly this size.
export default function KeenAvatar() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
    <img
      src="/keen/avatar@1x.webp"
      srcSet="/keen/avatar@1x.webp 1x, /keen/avatar@2x.webp 2x"
      alt="Keen the meerkat"
      width={34}
      height={34}
      className="shrink-0"
    />
  );
}

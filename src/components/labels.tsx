/** Logo lockup (mark and wordmark). The light-text variant shows in the dark theme; the sign-in pages are always light. */
export function Wordmark({ height = 32 }: { height?: number }) {
  const w = Math.round((height * 1880) / 380);
  return (
    <span className="ww-logo" style={{ height }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ww-logo__light" src="/brand/logo-light.png" alt="" width={w} height={height} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ww-logo__dark" src="/brand/logo-dark.png" alt="" width={w} height={height} />
    </span>
  );
}

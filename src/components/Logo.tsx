/** Wickwise wordmark: Schibsted Grotesk 800, the two i's drawn as candles (dotless ı with blue wicks). Scales with `size` (font-size in px). */
export function Logo({ size = 24 }: { size?: number }) {
  return (
    <span className="wm" aria-label="Wickwise" role="img" translate="no" style={{ fontSize: size }}>
      <span aria-hidden="true">
        W<span className="ci">ı</span>ckw<span className="ci b">ı</span>se
      </span>
    </span>
  );
}

// Pure timing calculations. Integration into the battle clocks is still required.
export function vfxPhaseDuration(config, hero, action, originalMs) {
  const original = Number(originalMs);
  if (!Number.isFinite(original) || original <= 0) throw new RangeError('originalMs must be positive');
  const override = config.heroes?.[hero]?.[action];
  if (override === 'original') return original;
  const configured = override ?? config.defaults?.[action];
  if (!Number.isFinite(configured) || configured <= 0) throw new RangeError('missing or invalid VFX duration');
  return configured;
}

// Map an original phase-local marker onto the new fixed-duration clock.
export function scaleVfxMarker(markerMs, originalMs, durationMs) {
  if (![markerMs, originalMs, durationMs].every(Number.isFinite) || originalMs <= 0 || durationMs <= 0 || markerMs < 0 || markerMs > originalMs) throw new RangeError('invalid phase marker');
  return markerMs * durationMs / originalMs;
}

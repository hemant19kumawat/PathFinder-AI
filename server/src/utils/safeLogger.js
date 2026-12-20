export function redactSecrets(input) {
  return String(input || '')
    .replace(/\bgsk_[A-Za-z0-9_-]+/g, 'gsk_[REDACTED]')
    .replace(/\btvly-[A-Za-z0-9_-]+/g, 'tvly-[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
}

export function logSafeError(context, err) {
  const safePayload = {
    context,
    name: err?.name || 'Error',
    status: err?.status || err?.statusCode || undefined,
    code: err?.code || undefined,
    message: redactSecrets(err?.message || 'Unknown error'),
  };
  console.error('[PathFinder Error]', JSON.stringify(safePayload));
}

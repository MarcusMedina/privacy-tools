const cryptoSource = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Uniform integer in [0, n). Rejection sampling avoids modulo bias. */
export function randomInt(n, source = cryptoSource) {
  if (!Number.isInteger(n) || n < 1 || n > 2 ** 32) throw new RangeError('n out of range');
  const limit = 2 ** 32 - (2 ** 32 % n);
  let value;
  do { value = source(); } while (value >= limit);
  return value % n;
}

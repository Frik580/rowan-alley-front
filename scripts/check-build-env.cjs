if (process.env.VERCEL) {
  const value = process.env.REACT_APP_API_URL;
  let origin;
  try {
    origin = new URL(value);
  } catch {
    // Invalid or absent configuration is reported without echoing the value.
  }
  if (origin?.protocol !== 'https:' || origin.origin !== value
    || /(?:^|\.)localhost$/.test(origin.hostname) || /^127\.|^\[::1\]$/.test(origin.hostname)) {
    console.error('Set REACT_APP_API_URL to the public HTTPS origin of the backend.');
    process.exitCode = 1;
  }
}

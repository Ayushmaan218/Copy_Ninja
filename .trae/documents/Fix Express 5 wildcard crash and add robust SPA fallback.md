## Problem Diagnosis
- Error originates from Express 5’s path-to-regexp rejecting wildcard patterns like `/*` and invalid patterns without a leading `/`.
- Current fallback route in `server/index.js:41-45` uses a wildcard and triggers `Missing parameter name at index 2: /*`.

## Proposed Fix
- Replace the wildcard route with a safe, pattern-less middleware that only serves `index.html` for non-API GET requests.
- Keep static serving (`express.static(distPath)`) as-is and position fallback after API routes and static.

## Code Changes
- File: `server/index.js`
- Replace the SPA fallback block with:
```js
// SPA fallback for non-API GET routes
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api/')) return next();
  return res.sendFile(path.join(distPath, 'index.html'));
});
```
- Optional alternative if you prefer a route pattern: use a valid Express 5 pattern with leading slash
```js
app.get('/:path(*)', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  return res.sendFile(path.join(distPath, 'index.html'));
});
```

## Debug/Verification Steps
- `npm start` at repo root; expect logs: MongoDB connect + server port.
- Verify endpoints:
  - `GET /` returns "Backend is alive!" (`server/index.js:37-39`).
  - `GET /some/path` serves `client/dist/index.html`.
  - `POST /api/clipboard/text` and `GET /api/clipboard/:code` work without hitting fallback.
- For production SPA, ensure `client/dist` exists (`npm run build`) before `npm start`.

## Notes
- This approach avoids path-to-regexp parsing issues entirely by using middleware without a route pattern.
- Keeps API and static routes unaffected; only non-API GET requests fall through to the SPA.

Please confirm and I’ll apply the fix and run the verification steps.
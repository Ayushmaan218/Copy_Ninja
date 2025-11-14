## Goals
- Make the interface visually catchy, clean, and responsive.
- Improve ease-of-use for upload/retrieve flows.
- Add practical features for sharing, previewing, and managing items.
- Keep the single-deploy backend intact and optimize where helpful.

## UI/UX Improvements (Client)
1. Visual refresh
- Glass-card styling with subtle blur, rounded corners, soft shadows
- Elevated header with emoji icon, better hierarchy, and spacing
- Unified button styles, hover/focus states, and reduced visual noise
- Consistent typography and color palette; accessible contrast
2. Upload experience
- Drag-and-drop zone for files with live file details
- Upload progress bar via Axios `onUploadProgress`
- Expiry selector (15 min / 1 hour / 24 hours)
3. Share experience
- After upload: show same-origin share link and 4-digit code
- QR code modal using existing `qrcode.react`
- One-click copy buttons for link and code
4. Retrieve experience
- Segmented 4-digit code input with auto-advance, paste support
- Clear success state with file type badge; manual re-download button remains
- Better error messages and inline reset actions
5. Responsiveness & polish
- Mobile-first layout, tighter spacing on small screens
- Smooth micro-animations for transitions and success states

## Feature Additions (Client + Server)
1. Configurable expiry
- Client: send `expiresIn` (minutes) with text and file uploads
- Server: honor `expiresIn` to compute `expiresAt` (min/max bounds)
2. Share link + metadata
- Client: display share URL `/${code}` and QR
- Server: GET `/:code` extends response with `createdAt`, `expiresAt`, `ttlMinutesRemaining`
3. Quick existence check
- Server: `HEAD /api/clipboard/:code` returns 200/404 for fast validation
4. Optional revoke with PIN (basic control)
- Client: optionally set a numeric `pin` on upload
- Server: store `pin` and add `DELETE /api/clipboard/:code` requiring matching `pin`
5. Download headers
- Server: add `Cache-Control: no-store` and robust content-disposition; stream remains via `sendFile`

## Files to Update
- `client/src/components/UploadForm.jsx`: drag-drop, progress bar, expiry, PIN, share link/QR
- `client/src/components/RetrieveForm.jsx`: segmented input, improved states, HEAD check
- `client/src/components/RetrieveForm.css`: modern cards, buttons, inputs, progress, modal styles
- `client/src/index.css`: global palette, header spacing, responsive tweaks
- `server/routes/clipboard.js`: accept `expiresIn`, add `HEAD` and `DELETE` route, extend metadata
- `server/models/Clipboard.js`: add optional `pin` field (string)

## Safeguards & Limits
- Bound `expiresIn` between 15 minutes and 24 hours; default 60 minutes
- Rate limit already applied on `/api`; keep JSON body limits
- No persistent user accounts; PIN is optional and scoped to code

## Verification
- Build frontend, start server; test flows:
- Upload text/file with different expiry; see progress and code/link/QR
- Retrieve via code; segmented input accepts paste and shows metadata
- HEAD check returns 200/404 quickly
- Revoke with correct PIN deletes entry; wrong PIN returns 403
- Mobile viewport renders cleanly; keyboard navigation works; focus states visible

## Delivery
- I will implement these changes within existing files where possible, keeping new components minimal, and verify the UX and API behavior end-to-end.

Please confirm to proceed and I’ll start coding and testing this upgrade.
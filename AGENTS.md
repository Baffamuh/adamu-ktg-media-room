<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All media rendering runs in the browser (canvas + MediaRecorder + Web Audio, `src/lib/media/recorder.ts`); no paid APIs or servers — the project has zero budget.
- Brand logo lives in `public/brand/` (not a Lovable CDN asset) so the app also works when deployed to Vercel (`vercel.json` builds with NITRO_PRESET=vercel).
- No sign-in pages: the app opens straight to the Media Room dashboard.
- Every export must be validated (`validateVideo`) before a download button appears.

- Keep source duration and dimensions as editing defaults; explicit trim and resolution controls are the only way to shorten or resize a clip.
- Share recording and length validation in `src/lib/media/recorder.ts`; always release tracks, audio contexts and media elements after success, failure or cancellation.
- Use `src/lib/media/ticker.ts` for the editor's ticker in both preview and export so its timing spans the full clip.
- Use `src/lib/media/export-settings.ts` for full-source segment selection and bitrate estimates; encoded exports are not byte-identical originals.
- Persist private editor settings through the validated versioned schema in `src/lib/media/projects.ts`; browser storage and JSON backups never contain media bytes or object URLs, and restored projects require matching original files.
- Keep editor preview canvases bounded independently of export resolution to avoid duplicate high-resolution surfaces; render exports on a dedicated canvas and enforce a conservative encoded-output memory budget.
- Stall recovery pauses the recorder and all audio sources, retries at the same source position without skipping footage, and fails after three attempts; never replace synchronous audio exports with silent frame stepping.
- Exception to browser-only: flyer AI copy (`src/lib/flyer-copy.server.ts`) calls the Lovable AI Gateway server-side, because the user explicitly requested it; keep all media processing in the browser.
- Render song-style previews at a bounded size and exports on a separate full-size canvas so previews do not duplicate high-resolution export surfaces.
- Keep reference-style lyric backgrounds muted and aligned to absolute song time; shorter footage holds its last frame without truncating the audio.
- Use the same canvas drawing functions for flyer thumbnails, live previews and downloads so template cards represent actual designs.
- Finalize every recorded export with browser-side lossless packet remuxing in `src/lib/media/finalize.ts` before validation; finalized containers need duration and seek indexes, and no audio/video tracks may be discarded.
- Mix export audio at 48 kHz, reserve memory for container finalization, and prefer standards-compatible H.264/AAC MP4; WebM fallback must not be advertised as guaranteed WhatsApp-compatible.
- Share layer positioning through `src/lib/media/position.ts` and `MoveControls.tsx`; apply identical transforms in previews and exports and keep editor positions in backward-compatible validated project settings.
- Cache audiogram static layers at the current canvas size and cap live visualization to 30 FPS to reduce mobile drawing load.

# Current work
- [x] Add bounded stall recovery, cancellation and memory-aware recording safeguards.
- [x] Add lightweight preview, device warnings, safe export settings and output-size estimates.
- [x] Add private named project saving, restore, rename/delete and project-file backups with media relinking.
- [x] Verify export, recovery, project round trips and existing tests.

Verified: 20 automated tests passed; browser checks covered local save/reload/relink, rename/delete, JSON backup/import, reduced preview dimensions, full 36-second picture/audio/ticker export with injected stall recovery, cancellation, exhausted retries without a partial download, and mobile overflow. No real long high-bitrate 1 GB source was available for this update; device/codec limits remain.

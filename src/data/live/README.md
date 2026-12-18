The live board reads `board.json` from this folder at build time, if present.

`board.json` is produced by the pipeline (`eaqf/board_run.py`) and copied here
by the build. Files with `"mode": "live"` are shown. Any other mode (dry run,
synthetic example) is shown only when the build runs with `SHOW_REHEARSAL=1`,
for local previews; it never reaches the public site, because the record
starts on the day the protocol is frozen.

Do not commit a `board.json` here by hand.

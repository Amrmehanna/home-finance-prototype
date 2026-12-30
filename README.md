# Home Finance – التمويل العقاري (Prototype)

Interactive mobile prototype of the Home Finance mortgage calculator.

- `index.html` — the standalone prototype (served by GitHub Pages).
- `tools/` — the source design file and the script that builds `index.html` from it:
  `python3 tools/build.py tools/Prototype.dc.html .` (needs `vendor/package/dist/morphdom-umd.min.js` from morphdom@2.7.4 next to `tools/..`; it is already inlined in `index.html`).

## Treasury Bills

The Treasury Bills mobile and admin prototypes are in `treasury-bills/` and `treasury-bills-admin/`. Read `AGENTS.md` before changing them.

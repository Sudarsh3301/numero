# PDF Report Download — Design

## Context

The numerology app (`NumerologyDashboard.tsx` for individuals, `CoupleComparison.tsx` for couples)
renders the full analysis report as a live, client-side React dashboard. There is no
export/print/PDF feature today. This spec adds a "Download PDF" capability so users can save
a snapshot of their report.

## Goals

- Let users download the individual report as a PDF.
- Let users download the couples comparison report as a PDF.
- The PDF should closely visually match what's on screen (colors, cards, grid layout).
- Ship as client-side only — no new server/backend infrastructure.

## Non-goals

- Per-section/selective export (out of scope; whole-report export only).
- Server-side rendering (Puppeteer/headless Chromium) — rejected due to added infra cost.
- A parallel vector PDF layout (`@react-pdf/renderer`) — rejected due to doubled maintenance
  (every dashboard UI change would need a matching PDF-layout change).

## Approach

**Client-side DOM capture** using `html2canvas` + `jsPDF`. The actual rendered dashboard DOM is
screenshotted and sliced into a multi-page PDF. This was chosen over the alternatives because:

- The app is already 100% client-rendered with no backend rendering infra — adding a headless
  browser just for this would be disproportionate.
- It requires the least new code/maintenance surface: no parallel component tree to keep in
  sync with the live dashboard.
- Trade-off accepted: text in the PDF is rasterized (not selectable/searchable), and multi-page
  slicing requires care to avoid awkward mid-card page breaks.

## Architecture

### New dependencies
- `html2canvas`
- `jsPDF`

### New utility module: `lib/pdf/generateReportPdf.ts`
Exports a function that takes a DOM container ref and filename metadata (name(s), date) and:

1. Temporarily hides `ChatPanel` (and any other fixed/floating UI) via a CSS class toggle before
   capture, restores it after.
2. Runs `html2canvas` on the report container element at `scale: 2` for crisp text/graphics.
3. Slices the resulting canvas into A4-height chunks and adds each as a page image into a
   `jsPDF` document, avoiding mid-card splits where reasonably possible.
4. Draws a simple header (app name, text-only — no logo asset exists today) on page 1, and a
   footer ("Generated on <date>" + "Page X of Y") on every page.
5. Calls `doc.save(filename)` to trigger the browser download.

### New UI: `DownloadReportButton`
- A button rendered in `NumerologyDashboard.tsx` (individual report) and `CoupleComparison.tsx`
  (couples report).
- Wraps the existing report sections in a container `ref` used as the capture target.
- Shows a loading/disabled state while capture runs (html2canvas is async, ~1-2s).
- On failure (e.g. html2canvas throws on unsupported CSS), shows an inline error message near
  the button — reusing the existing inline-error pattern from the two-phase `calculate()`
  narrative-failure handling (see `f39b94c`).

### Capture scope
- Container wraps hero/insights/action/timeline sections already rendered in
  `NumerologyDashboard.tsx`.
- `ChatPanel` is explicitly excluded (outside the container, or hidden during capture).
- Couples reports use the same utility against `CoupleComparison.tsx`'s own container.

### Filename convention
- Individual: `Numerology-Report-<Name>-<YYYY-MM-DD>.pdf`, with the name sanitized to
  filesystem-safe characters.
- Couples: both names (or a joint label) in place of `<Name>`.

## Error handling

If `html2canvas` capture throws (unsupported CSS feature, etc.), the button shows an inline
error message rather than failing silently. No retry logic beyond letting the user click again.

## Testing

No automated test framework can practically exercise rasterized PDF/canvas output. Verification
will be manual (per the `verify` skill):
- Click "Download PDF" on a single-person report — confirm the PDF opens, content matches the
  live dashboard, `ChatPanel` is absent, pagination doesn't awkwardly split key content, and the
  filename is correct.
- Repeat for a couples report.

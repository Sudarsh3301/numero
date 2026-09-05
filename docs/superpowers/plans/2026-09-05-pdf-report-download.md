# PDF Report Download Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Download PDF" button that captures the live individual report (`NumerologyDashboard`) and couples report (`CoupleComparison`) as a multi-page PDF, matching what's on screen.

**Architecture:** Client-side only. A new utility (`lib/pdf/generateReportPdf.ts`) uses `html2canvas` to screenshot a DOM container ref, then `jsPDF` to slice that screenshot into paginated PDF pages with a header/footer, and triggers a browser download. A new `DownloadReportButton` component wraps the click handling, loading state, and error display, and is dropped into `loshu.tsx` next to both the individual dashboard and the couples comparison, each wrapped in its own capture container.

**Tech Stack:** Next.js 14 (App Router), React 18, TypeScript, `html2canvas`, `jsPDF`.

---

## File Structure

- **Create** `lib/pdf/generateReportPdf.ts` — pure(-ish) utility: `generateReportPdf(container: HTMLElement, opts: { fileNameBase: string }): Promise<void>`. Owns html2canvas capture, jsPDF pagination, header/footer drawing, save. Throws on failure (caller handles UI).
- **Create** `components/numerology/DownloadReportButton.tsx` — presentational + orchestration component. Takes a `getContainer: () => HTMLElement | null` prop and a `fileNameBase` prop. Manages `idle | loading | error` state, calls `generateReportPdf`, shows inline error text on failure.
- **Modify** `components/numerology/NumerologyDashboard.tsx` — wrap the existing report content (everything currently inside the outer `<div>` except `ChatPanel`) in a `ref`-attached container div, and render `DownloadReportButton` above it.
- **Modify** `components/numerology/CoupleComparison.tsx` — wrap its root content in a `ref`-attached container div, accept an optional button slot (rendered by the parent) OR render `DownloadReportButton` internally — decision: render internally for symmetry with `NumerologyDashboard` (see Task 3).
- **Modify** `package.json` — add `html2canvas` and `jspdf` dependencies.

No test files are created — per the spec, rasterized PDF/canvas output isn't practically unit-testable with the existing Vitest setup (no jsdom canvas mocking infra exists in this repo). Verification is manual, per Task 5.

---

### Task 1: Install dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install html2canvas and jsPDF**

Run: `cd "D:\repo\numero" && npm install html2canvas jspdf`

Expected: `package.json` dependencies gain `html2canvas` and `jspdf` entries; `package-lock.json` updates.

- [ ] **Step 2: Verify install**

Run: `cd "D:\repo\numero" && node -e "require.resolve('html2canvas'); require.resolve('jspdf'); console.log('ok')"`

Expected: prints `ok` with no error.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add html2canvas and jspdf for PDF report export"
```

---

### Task 2: PDF generation utility

**Files:**
- Create: `lib/pdf/generateReportPdf.ts`

- [ ] **Step 1: Write the utility**

```typescript
// lib/pdf/generateReportPdf.ts
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface GenerateReportPdfOptions {
  fileNameBase: string;
}

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;
const MARGIN_PT = 24;
const HEADER_HEIGHT_PT = 36;
const FOOTER_HEIGHT_PT = 24;

function sanitizeFileNamePart(part: string): string {
  return part
    .trim()
    .replace(/[^a-zA-Z0-9\- ]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'Report';
}

function todayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export async function generateReportPdf(
  container: HTMLElement,
  opts: GenerateReportPdfOptions
): Promise<void> {
  const canvas = await html2canvas(container, {
    scale: 2,
    backgroundColor: '#100d09',
    useCORS: true,
  });

  const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });

  const usableWidthPt = A4_WIDTH_PT - MARGIN_PT * 2;
  const usablePageHeightPt = A4_HEIGHT_PT - MARGIN_PT * 2 - HEADER_HEIGHT_PT - FOOTER_HEIGHT_PT;

  const pxPerPt = canvas.width / usableWidthPt;
  const pageHeightPx = usablePageHeightPt * pxPerPt;
  const totalPages = Math.max(1, Math.ceil(canvas.height / pageHeightPx));

  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = canvas.width;
  const pageCtx = pageCanvas.getContext('2d');
  if (!pageCtx) {
    throw new Error('Unable to acquire 2D canvas context for PDF pagination');
  }

  for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
    if (pageIndex > 0) {
      pdf.addPage();
    }

    const sliceStartPx = pageIndex * pageHeightPx;
    const sliceHeightPx = Math.min(pageHeightPx, canvas.height - sliceStartPx);

    pageCanvas.height = sliceHeightPx;
    pageCtx.clearRect(0, 0, pageCanvas.width, pageCanvas.height);
    pageCtx.drawImage(
      canvas,
      0,
      sliceStartPx,
      canvas.width,
      sliceHeightPx,
      0,
      0,
      canvas.width,
      sliceHeightPx
    );

    const sliceImageData = pageCanvas.toDataURL('image/png');
    const sliceHeightPt = sliceHeightPx / pxPerPt;

    if (pageIndex === 0) {
      pdf.setFontSize(14);
      pdf.setTextColor(20, 20, 20);
      pdf.text('Numero — Numerology Report', MARGIN_PT, MARGIN_PT + 18);
    }

    const imageTopPt = MARGIN_PT + HEADER_HEIGHT_PT;
    pdf.addImage(
      sliceImageData,
      'PNG',
      MARGIN_PT,
      imageTopPt,
      usableWidthPt,
      sliceHeightPt
    );

    pdf.setFontSize(9);
    pdf.setTextColor(120, 120, 120);
    const footerY = A4_HEIGHT_PT - MARGIN_PT;
    pdf.text(`Generated on ${todayIso()}`, MARGIN_PT, footerY);
    pdf.text(
      `Page ${pageIndex + 1} of ${totalPages}`,
      A4_WIDTH_PT - MARGIN_PT,
      footerY,
      { align: 'right' }
    );
  }

  const fileName = `Numerology-Report-${sanitizeFileNamePart(opts.fileNameBase)}-${todayIso()}.pdf`;
  pdf.save(fileName);
}
```

- [ ] **Step 2: Type-check**

Run: `cd "D:\repo\numero" && npx tsc --noEmit`

Expected: no errors referencing `lib/pdf/generateReportPdf.ts`.

- [ ] **Step 3: Commit**

```bash
git add lib/pdf/generateReportPdf.ts
git commit -m "feat: add html2canvas+jsPDF report pagination utility"
```

---

### Task 3: DownloadReportButton component

**Files:**
- Create: `components/numerology/DownloadReportButton.tsx`

- [ ] **Step 1: Write the component**

```tsx
// components/numerology/DownloadReportButton.tsx
'use client';

import { useCallback, useState } from 'react';
import { generateReportPdf } from '@/lib/pdf/generateReportPdf';

interface DownloadReportButtonProps {
  getContainer: () => HTMLElement | null;
  fileNameBase: string;
  className?: string;
}

export function DownloadReportButton({
  getContainer,
  fileNameBase,
  className,
}: DownloadReportButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  const handleClick = useCallback(async () => {
    const container = getContainer();
    if (!container) {
      setStatus('error');
      return;
    }

    setStatus('loading');
    try {
      await generateReportPdf(container, { fileNameBase });
      setStatus('idle');
    } catch (err) {
      console.error('PDF generation failed', err);
      setStatus('error');
    }
  }, [getContainer, fileNameBase]);

  return (
    <div className={className}>
      <button
        onClick={handleClick}
        disabled={status === 'loading'}
        className="px-4 py-2 rounded-xl text-sm font-semibold border border-white/10 bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {status === 'loading' ? 'Preparing PDF…' : 'Download PDF'}
      </button>
      {status === 'error' && (
        <p className="text-xs text-red-400 mt-2">
          Couldn't generate the PDF. Please try again.
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `cd "D:\repo\numero" && npx tsc --noEmit`

Expected: no errors referencing `DownloadReportButton.tsx`.

- [ ] **Step 3: Commit**

```bash
git add components/numerology/DownloadReportButton.tsx
git commit -m "feat: add DownloadReportButton component"
```

---

### Task 4: Wire capture container + button into NumerologyDashboard

**Files:**
- Modify: `components/numerology/NumerologyDashboard.tsx`

- [ ] **Step 1: Add ref, import, and button; wrap report sections in a capture container excluding ChatPanel**

Replace the top of the file (imports and function signature area) — add `useRef` to the React import and add the button import:

```tsx
import { memo, useState, useCallback, useRef } from 'react';
import { useNumerologyStore } from '@/store/useNumerologyStore';
import { LoShuGrid } from './LoShuGrid';
import { DriverConductorCard } from './DriverConductorCard';
import { PlaneBar } from './PlaneBar';
import { ArrowsPanel } from './ArrowsPanel';
import { ComplementaryCard } from './ComplementaryCard';
import { NarrativeCard } from './NarrativeCard';
import { PlanetDayCard } from './PlanetDayCard';
import { RemediesCard } from './RemediesCard';
import { PersonalYearCard } from './PersonalYearCard';
import { ChatPanel } from './ChatPanel';
import { HealthCard } from './HealthCard'; // Might be needed
import { RepetitionCard } from './RepetitionCard';
import { DownloadReportButton } from './DownloadReportButton';
```

Then inside the component, add the ref right after the existing `lockedNumber` state (after `NumerologyDashboard.tsx:44`):

```tsx
  const [lockedNumber, setLockedNumber] = useState<number | null>(null);
  const reportContainerRef = useRef<HTMLDivElement>(null);
```

Then restructure the returned JSX (`NumerologyDashboard.tsx:59-171`) so the capture container wraps sections 1–4 only, `ChatPanel` (section 5) stays outside it, and the download button sits above the container:

```tsx
  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 flex flex-col gap-6 font-sans relative">

      <div className="flex justify-end">
        <DownloadReportButton
          getContainer={() => reportContainerRef.current}
          fileNameBase={label}
        />
      </div>

      <div ref={reportContainerRef} className="flex flex-col gap-12">

        {/* SECTION 1: HERO */}
        <section className="flex flex-col gap-6">
          {!isSingle && <h2 className="text-xl font-bold text-white/50">{label} Dashboard</h2>}
          <div className="grid grid-cols-1 md:grid-cols-[45%_55%] gap-6 md:gap-10 items-stretch">

            <div className="order-1 md:col-start-2 md:row-start-1 w-full">
              <DriverConductorCard m={profile} label={label} color={color} />
            </div>

            {/* LEFT: 45% Width (Desktop) */}
            <div className="order-2 md:col-start-1 md:row-start-1 md:row-span-2 flex flex-col items-center justify-center gap-6 p-4 md:p-6 rounded-3xl h-full">
              <div className="w-full flex justify-center">
                <LoShuGrid
                  counts={profile.counts || {}}
                  color={color}
                  onCellHover={handleCellHover}
                  onCellClick={handleCellClick}
                />
              </div>

              <div className="flex justify-between items-center w-full max-w-[280px] bg-black/20 px-6 py-4 rounded-xl border border-white/5">
                <div className="text-center flex-1">
                  <div className="text-[10px] text-white/40 mb-1 font-bold tracking-wider uppercase">Missing</div>
                  <div className="text-[15px] font-bold text-red-400">
                    {profile.missing?.length ? profile.missing.join(" ") : "—"}
                  </div>
                </div>
                <div className="w-[1px] h-8 bg-white/10 mx-2" />
                <div className="text-center flex-1">
                  <div className="text-[10px] text-white/40 mb-1 font-bold tracking-wider uppercase">Strong</div>
                  <div className="text-[15px] font-bold text-white" style={{ textShadow: `0 0 10px ${color}` }}>
                    {profile.repeated?.length ? profile.repeated.join(" ") : "—"}
                  </div>
                </div>
              </div>
            </div>

            <div className="order-3 md:col-start-2 md:row-start-2 flex flex-col gap-6 w-full">
              <div className="w-full bg-black/10 rounded-2xl">
                <PlaneBar planes={profile.planes} />
              </div>
              <div className="w-full bg-black/10 rounded-2xl">
                <ArrowsPanel arrows={profile.arrows} />
              </div>
              {profile.repetitionEffects?.length > 0 && (
                <div className="w-full mt-2">
                  <RepetitionCard effects={profile.repetitionEffects} />
                </div>
              )}
            </div>

          </div>

          {/* Inline insight strip */}
          <div className="w-full bg-indigo-50/50 dark:bg-indigo-900/20 text-indigo-900 dark:text-indigo-200 p-4 rounded-xl text-center text-sm md:text-base font-medium">
            {selectedNumber
              ? `Highlighting insights for Number ${selectedNumber}`
              : `A balanced grid indicates a harmonized approach to life's challenges.`}
          </div>
        </section>

        {/* SECTION 2: INSIGHTS */}
        <section className="flex flex-col gap-8">
          <ComplementaryCard missing={profile.missing} present={profile.present} label={label} />
          {(narrative?.sections || narrativeLoading || narrativeError) && (
            <NarrativeCard
              sections={narrative?.sections ?? []}
              isGenerating={narrativeLoading ?? false}
              onGenerate={onRetryNarrative}
              errorMessage={narrativeError ?? undefined}
            />
          )}
        </section>

        {/* SECTION 3: ACTION */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <PlanetDayCard
            driver={profile.driver}
            conductor={profile.conductor}
            driverPlanet={profile.rulingPlanet?.name}
            conductorPlanet={profile.conductorPlanet?.name}
            label={label}
          />
          <RemediesCard remedies={profile.remedies || []} label={label} />
        </section>

        {/* SECTION 4: TIMELINE */}
        <section className="w-full flex flex-col md:flex-row gap-8">
          <div className="flex-1">
            <PersonalYearCard personalYear={profile.personalYear} label={label} />
          </div>
          <div className="flex-1">
            <HealthCard health={profile.healthProfile} age={profile.age} label={label} />
          </div>
        </section>

      </div>

      {/* SECTION 5: INTERACTIVE (excluded from PDF capture) */}
      {chatProps && (
        <section className="fixed bottom-6 right-6 z-50">
          <ChatPanel
             chartContext={chatProps.chartContext}
             lang={chatProps.lang}
             fetchFollowUp={chatProps.fetchFollowUp}
          />
        </section>
      )}

    </div>
  );
});
```

- [ ] **Step 2: Type-check**

Run: `cd "D:\repo\numero" && npx tsc --noEmit`

Expected: no errors referencing `NumerologyDashboard.tsx`.

- [ ] **Step 3: Commit**

```bash
git add components/numerology/NumerologyDashboard.tsx
git commit -m "feat: wire PDF capture container and download button into NumerologyDashboard"
```

---

### Task 5: Wire capture container + button into CoupleComparison

**Files:**
- Modify: `components/numerology/CoupleComparison.tsx`

- [ ] **Step 1: Add ref, import, and button; wrap root content in a capture container**

Replace the full file contents:

```tsx
import React, { useRef } from 'react';
import { PERSON_COLORS } from '@/lib/theme';
import { LoShuGrid } from './LoShuGrid';
import { PlaneBar } from './PlaneBar';
import { DownloadReportButton } from './DownloadReportButton';

interface CoupleComparisonProps {
  m1: any;
  m2: any;
  label1?: string;
  label2?: string;
}

export default function CoupleComparison({ m1, m2, label1 = 'Person 1', label2 = 'Person 2' }: CoupleComparisonProps) {
  const reportContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="w-full space-y-6">

      <div className="flex justify-end">
        <DownloadReportButton
          getContainer={() => reportContainerRef.current}
          fileNameBase={`${label1}-${label2}`}
        />
      </div>

      <div ref={reportContainerRef} className="w-full space-y-6">
        {/* Lo Shu Grids side by side */}
        <section className="flex flex-col md:flex-row gap-6 justify-center items-start">
          <div className="flex-1 text-center">
            <h3 className="text-sm font-semibold mb-2" style={{ color: PERSON_COLORS.p1 }}>{label1}</h3>
            <LoShuGrid counts={m1.counts} color={PERSON_COLORS.p1} cellSize={56} />
          </div>
          <div className="flex-1 text-center">
            <h3 className="text-sm font-semibold mb-2" style={{ color: PERSON_COLORS.p2 }}>{label2}</h3>
            <LoShuGrid counts={m2.counts} color={PERSON_COLORS.p2} cellSize={56} />
          </div>
        </section>

        {/* Missing / Strong numbers */}
        <section className="flex flex-col md:flex-row gap-4">
          {[
            { profile: m1, color: PERSON_COLORS.p1, label: label1 },
            { profile: m2, color: PERSON_COLORS.p2, label: label2 },
          ].map(({ profile, color, label }) => (
            <div key={label} className="flex-1 rounded-card border border-white/10 p-4">
              <h4 className="text-xs font-semibold mb-2" style={{ color }}>{label}</h4>
              <p className="text-xs text-white/50">
                Missing: <span className="text-white/80">{profile.missing?.join(', ') || '—'}</span>
              </p>
              <p className="text-xs text-white/50 mt-1">
                Strong: <span className="text-white/80">{profile.repeated?.join(', ') || '—'}</span>
              </p>
            </div>
          ))}
        </section>

        {/* Plane Balance dual-bar */}
        <section>
          <PlaneBar
            planes={m1.planes}
            color={PERSON_COLORS.p1}
            planes2={m2.planes}
            color2={PERSON_COLORS.p2}
          />
          <div className="flex gap-4 mt-2 text-xs text-white/50 px-1">
            <span style={{ color: PERSON_COLORS.p1 }}>■ {label1}</span>
            <span style={{ color: PERSON_COLORS.p2 }}>■ {label2}</span>
          </div>
        </section>

        {/* Personal Year comparison */}
        <section className="flex flex-col md:flex-row gap-4">
          {[
            { profile: m1, color: PERSON_COLORS.p1, label: label1 },
            { profile: m2, color: PERSON_COLORS.p2, label: label2 },
          ].map(({ profile, color, label }) => (
            <div key={label} className="flex-1 rounded-card border border-white/10 p-4 text-center">
              <h4 className="text-xs font-semibold mb-1" style={{ color }}>{label}</h4>
              <p className="text-xs text-white/40">Personal Year</p>
              <p className="text-3xl font-bold mt-1" style={{ color, fontFamily: 'var(--font-newsreader)' }}>
                {profile.personalYear ?? '—'}
              </p>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `cd "D:\repo\numero" && npx tsc --noEmit`

Expected: no errors referencing `CoupleComparison.tsx`.

- [ ] **Step 3: Commit**

```bash
git add components/numerology/CoupleComparison.tsx
git commit -m "feat: wire PDF capture container and download button into CoupleComparison"
```

---

### Task 6: Manual verification

No automated test covers rasterized PDF output (see File Structure note). Verify by hand:

- [ ] **Step 1: Start the dev server**

Run: `cd "D:\repo\numero" && npm run dev`

Expected: server starts on `http://localhost:3000` with no build errors.

- [ ] **Step 2: Generate a single-person report and download its PDF**

In the browser: fill in one person's details, click "Reveal My Numbers", wait for the dashboard to render, click "Download PDF" in the individual dashboard.

Expected: a file named `Numerology-Report-<Name>-<YYYY-MM-DD>.pdf` downloads. Open it and confirm:
- Content matches hero/insights/action/timeline sections seen on screen.
- The floating chat panel is NOT present in the PDF.
- Header shows "Numero — Numerology Report" on page 1; every page has a footer with the date and "Page X of Y".
- No section is awkwardly sliced in an unreadable way across a page break (minor bar-chart splits are acceptable; a card's heading separated from all of its body text is not).

- [ ] **Step 3: Generate a couples report and download its PDF**

In the browser: switch to couple mode, fill in both people's details, click "Reveal My Numbers", click "Download PDF" in the couples comparison section.

Expected: a file named `Numerology-Report-<Name1>-<Name2>-<YYYY-MM-DD>.pdf` downloads with both people's Lo Shu grids, missing/strong numbers, plane balance, and personal year comparison visible, matching the on-screen layout.

- [ ] **Step 4: Verify error state**

In the browser devtools console, temporarily throw inside `generateReportPdf` (e.g. via a breakpoint that forces an exception), or simulate by calling the button when the container ref is briefly null (e.g. click immediately during a re-render) — simplest: patch `getContainer` in devtools to return `null` and click.

Expected: button shows "Couldn't generate the PDF. Please try again." inline error text, and does not crash the page.

- [ ] **Step 5: Run full type-check and existing test suite as a regression check**

Run: `cd "D:\repo\numero" && npx tsc --noEmit && npm run test:run`

Expected: no new type errors; existing Vitest suite passes unchanged (this feature adds no new automated tests, so pass/fail counts should match the pre-change baseline).

---

## Notes for the executing engineer

- The app's body background is the `gradient-void` Tailwind gradient (`tailwind.config.js:34`: `linear-gradient(160deg, #100d09 0%, #181310 55%, #0b0a08 100%)`), not a flat color. `html2canvas`'s `backgroundColor: '#100d09'` in Task 2 uses the gradient's start color as a close approximation — html2canvas can't replicate a CSS gradient as its solid fallback background, so there may be a very slight tone mismatch at the edges. This is acceptable for v1; if it looks off in Task 6 manual verification, consider setting `backgroundColor: null` instead (transparent, letting the page's own gradient show through if the container is captured in place) as a quick alternative.
- If pagination slicing produces oddly-cut cards in practice (Step 2 of Task 6), a follow-up refinement would be to measure `section` element boundaries within the container and bias page breaks to fall between them rather than at a fixed pixel height — treat this as a possible fast-follow, not a blocker for initial ship, since the spec explicitly accepts "avoiding mid-card splits where reasonably possible" rather than guaranteeing it.

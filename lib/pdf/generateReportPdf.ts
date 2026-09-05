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

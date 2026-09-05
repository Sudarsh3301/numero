import jsPDF from 'jspdf';

export interface GenerateReportPdfOptions {
  fileNameBase: string;
}

const MARGIN_PT = 24;
const HEADER_HEIGHT_PT = 36;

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
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
  const pageWidthPt = pdf.internal.pageSize.getWidth();
  const pageHeightPt = pdf.internal.pageSize.getHeight();
  const usableWidthPt = pageWidthPt - MARGIN_PT * 2;

  pdf.setFontSize(14);
  pdf.setTextColor(20, 20, 20);
  pdf.text('Numero — Numerology Report', MARGIN_PT, MARGIN_PT + 18);

  await pdf.html(container, {
    x: MARGIN_PT,
    y: MARGIN_PT + HEADER_HEIGHT_PT,
    width: usableWidthPt,
    windowWidth: container.scrollWidth,
    autoPaging: 'slice',
    margin: [MARGIN_PT + HEADER_HEIGHT_PT, MARGIN_PT, MARGIN_PT, MARGIN_PT],
    html2canvas: {
      scale: usableWidthPt / container.scrollWidth,
      backgroundColor: '#100d09',
      useCORS: true,
    },
  });

  const pageCount = pdf.getNumberOfPages();
  for (let pageIndex = 1; pageIndex <= pageCount; pageIndex++) {
    pdf.setPage(pageIndex);
    pdf.setFontSize(9);
    pdf.setTextColor(120, 120, 120);
    const footerY = pageHeightPt - MARGIN_PT / 2;
    pdf.text(`Generated on ${todayIso()}`, MARGIN_PT, footerY);
    pdf.text(
      `Page ${pageIndex} of ${pageCount}`,
      pageWidthPt - MARGIN_PT,
      footerY,
      { align: 'right' }
    );
  }

  const fileName = `Numerology-Report-${sanitizeFileNamePart(opts.fileNameBase)}-${todayIso()}.pdf`;
  pdf.save(fileName);
}

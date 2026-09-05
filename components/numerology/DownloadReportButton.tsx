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

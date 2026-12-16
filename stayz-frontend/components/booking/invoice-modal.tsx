'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  Download,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { paymentsApi } from '@/lib/api/payments';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: number;
}

const STAYZ_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 30 30" fill="none"><rect x="1" y="1" width="28" height="28" rx="5" stroke="#1E1E1E" stroke-width="1.5"/><path d="M10 29V16C10 12.134 12.239 9 15 9C15 9 20 12.134 20 16V29" stroke="#E8A838" stroke-width="2.2" stroke-linecap="round"/></svg>`;

function renderStayzLogoDataUrl(): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      const svgBlob = new Blob([STAYZ_LOGO_SVG], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 120;
        canvas.height = 120;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 120, 120);
          URL.revokeObjectURL(url);
          resolve(canvas.toDataURL('image/png'));
        } else {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

export function InvoiceModal({ isOpen, onClose, bookingId }: InvoiceModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const { data: invoice, isLoading, isError } = useQuery({
    queryKey: ['invoice', bookingId],
    queryFn: () => paymentsApi.getInvoice(bookingId),
    enabled: isOpen && !!bookingId,
  });

  if (!isOpen || typeof document === 'undefined') return null;

  const handleDownloadPdf = async () => {
    if (!invoice || isDownloading) return;
    setIsDownloading(true);

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      const marginX = 18;
      const pageWidth = 210;
      const contentWidth = pageWidth - marginX * 2; // 174mm
      const rightX = pageWidth - marginX;

      // ── 1. Header & Stayz Logo ──
      const logoDataUrl = await renderStayzLogoDataUrl();
      if (logoDataUrl) {
        doc.addImage(logoDataUrl, 'PNG', marginX, 18, 10.5, 10.5);
      } else {
        doc.setDrawColor(30, 30, 30);
        doc.setLineWidth(0.5);
        doc.roundedRect(marginX, 18, 10.5, 10.5, 1.8, 1.8, 'S');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(30, 30, 30);
      doc.text('stayz', marginX + 13.5, 25.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(102, 102, 102);
      doc.text('Curated Stays & Holiday Rentals', marginX, 34.5);
      doc.setTextColor(136, 136, 136);
      doc.text('contact@stayz.com  ·  www.stayz.com', marginX, 39.5);

      // Right header: Invoice metadata & Paid seal
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(110, 30, 42);
      doc.text('INVOICE / FACTURE', rightX, 20, { align: 'right' });

      doc.setFont('courier', 'bold');
      doc.setFontSize(13.5);
      doc.setTextColor(30, 30, 30);
      doc.text(invoice.invoiceNumber, rightX, 26.5, { align: 'right' });

      const issuedDate = new Date(invoice.issueDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(102, 102, 102);
      doc.text(`Issued ${issuedDate}`, rightX, 32, { align: 'right' });

      // Paid in Full pill
      const pillW = 28;
      const pillH = 6.5;
      doc.setFillColor(236, 253, 245);
      doc.setDrawColor(167, 243, 208);
      doc.setLineWidth(0.35);
      doc.roundedRect(rightX - pillW, 35, pillW, pillH, 3.25, 3.25, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(6, 95, 70);
      doc.text('PAID IN FULL', rightX - pillW / 2, 39.4, { align: 'center' });

      // Header bottom divider
      doc.setDrawColor(230, 226, 220);
      doc.setLineWidth(0.5);
      doc.line(marginX, 47, rightX, 47);

      // ── 2. Billed To & Accommodation Cards ──
      const cardY = 55;
      const cardGap = 8;
      const cardW = (contentWidth - cardGap) / 2; // 83mm
      const cardH = 34;

      // Left card: Guest
      doc.setFillColor(250, 248, 245);
      doc.setDrawColor(239, 236, 230);
      doc.setLineWidth(0.35);
      doc.roundedRect(marginX, cardY, cardW, cardH, 3.5, 3.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(136, 136, 136);
      doc.text('BILLED TO (GUEST)', marginX + 5.5, cardY + 7);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);
      doc.text(doc.splitTextToSize(invoice.guestName, cardW - 11)[0] || '', marginX + 5.5, cardY + 14.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(102, 102, 102);
      doc.text(doc.splitTextToSize(invoice.guestEmail, cardW - 11)[0] || '', marginX + 5.5, cardY + 20.5);

      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(136, 136, 136);
      doc.text(`Booking #${invoice.bookingId}`, marginX + 5.5, cardY + 27.5);

      // Right card: Accommodation & Host
      const rightCardX = marginX + cardW + cardGap;
      doc.setFillColor(250, 248, 245);
      doc.setDrawColor(239, 236, 230);
      doc.roundedRect(rightCardX, cardY, cardW, cardH, 3.5, 3.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(136, 136, 136);
      doc.text('ACCOMMODATION & HOST', rightCardX + 5.5, cardY + 7);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);
      doc.text(
        doc.splitTextToSize(invoice.accommodationTitle, cardW - 11)[0] || '',
        rightCardX + 5.5,
        cardY + 14.5
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(102, 102, 102);
      const fullAddress = `${invoice.accommodationAddress}, ${invoice.accommodationCity}, ${invoice.accommodationCountry}`;
      doc.text(doc.splitTextToSize(fullAddress, cardW - 11)[0] || '', rightCardX + 5.5, cardY + 20.5);

      doc.setFontSize(8.5);
      doc.setTextColor(136, 136, 136);
      doc.text(`Hosted by ${invoice.hostName}`, rightCardX + 5.5, cardY + 27.5);

      // ── 3. Stay Dates Bar ──
      const datesY = 97;
      const datesH = 19;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(224, 219, 212);
      doc.roundedRect(marginX, datesY, contentWidth, datesH, 3.5, 3.5, 'FD');

      const colW = contentWidth / 3;
      doc.setDrawColor(239, 236, 230);
      doc.line(marginX + colW, datesY + 3.5, marginX + colW, datesY + datesH - 3.5);
      doc.line(marginX + colW * 2, datesY + 3.5, marginX + colW * 2, datesY + datesH - 3.5);

      const durationLabel = `${invoice.nights} night${invoice.nights !== 1 ? 's' : ''} · ${invoice.numberOfGuests} guest${invoice.numberOfGuests !== 1 ? 's' : ''}`;
      const dateCols = [
        { label: 'CHECK-IN', value: invoice.checkInDate },
        { label: 'CHECK-OUT', value: invoice.checkOutDate },
        { label: 'DURATION', value: durationLabel },
      ];
      dateCols.forEach((col, idx) => {
        const cx = marginX + colW * idx + colW / 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(136, 136, 136);
        doc.text(col.label, cx, datesY + 7, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(30, 30, 30);
        doc.text(col.value, cx, datesY + 13.8, { align: 'center' });
      });

      // ── 4. Itemized Breakdown Table ──
      const tableY = 126;
      const colDescX = marginX + 6;
      const colNightsX = marginX + 106;
      const colRateX = marginX + 138;
      const colAmtX = rightX - 6;

      // Table Header
      doc.setFillColor(250, 248, 245);
      doc.setDrawColor(239, 236, 230);
      doc.rect(marginX, tableY, contentWidth, 10, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(85, 85, 85);
      doc.text('DESCRIPTION', colDescX, tableY + 6.5);
      doc.text('NIGHTS', colNightsX, tableY + 6.5, { align: 'center' });
      doc.text('RATE', colRateX, tableY + 6.5, { align: 'right' });
      doc.text('AMOUNT', colAmtX, tableY + 6.5, { align: 'right' });

      let rowY = tableY + 10;

      // Row 1: Accommodation
      const row1H = 17;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(239, 236, 230);
      doc.rect(marginX, rowY, contentWidth, row1H, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 30, 30);
      doc.text(doc.splitTextToSize(invoice.accommodationTitle, 84)[0] || '', colDescX, rowY + 7);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(119, 119, 119);
      doc.text('Accommodation nightly rate', colDescX, rowY + 12.5);

      const nightlyTotal = Number(invoice.pricePerNight) * Number(invoice.nights);
      doc.setFontSize(10);
      doc.setTextColor(85, 85, 85);
      doc.text(String(invoice.nights), colNightsX, rowY + 9.5, { align: 'center' });
      doc.text(`$${Number(invoice.pricePerNight).toFixed(2)}`, colRateX, rowY + 9.5, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      doc.text(`$${nightlyTotal.toFixed(2)}`, colAmtX, rowY + 9.5, { align: 'right' });

      rowY += row1H;

      // Optional Row: Non-refundable discount
      if (invoice.nonRefundable) {
        const discH = 12;
        doc.setFillColor(250, 248, 245);
        doc.setDrawColor(239, 236, 230);
        doc.rect(marginX, rowY, contentWidth, discH, 'FD');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(85, 85, 85);
        doc.text('Non-refundable rate discount (10%)', colDescX, rowY + 7.5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(110, 30, 42);
        doc.text(`-$${(nightlyTotal * 0.1).toFixed(2)}`, colAmtX, rowY + 7.5, { align: 'right' });
        rowY += discH;
      }

      // Optional Row: Apology Promo Coupon Discount
      if (invoice.discountAmount && Number(invoice.discountAmount) > 0) {
        const promoH = 12;
        doc.setFillColor(244, 251, 247);
        doc.setDrawColor(239, 236, 230);
        doc.rect(marginX, rowY, contentWidth, promoH, 'FD');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(21, 101, 61);
        const promoLabel = invoice.couponCode
          ? `Stayz Apology Promo (${invoice.couponCode}, 10%)`
          : 'Stayz Apology Promo (10%)';
        doc.text(promoLabel, colDescX, rowY + 7.5);

        doc.setFont('helvetica', 'bold');
        doc.text(`-$${Number(invoice.discountAmount).toFixed(2)}`, colAmtX, rowY + 7.5, { align: 'right' });
        rowY += promoH;
      }

      // Fee rows
      const feeRows = [
        { label: 'Stayz Service & Technology Fee', val: 'Included' },
        { label: 'Occupancy Taxes & Processing', val: 'Included' },
      ];
      feeRows.forEach((r) => {
        const fh = 12;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(239, 236, 230);
        doc.rect(marginX, rowY, contentWidth, fh, 'FD');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(102, 102, 102);
        doc.text(r.label, colDescX, rowY + 7.5);
        doc.setTextColor(85, 85, 85);
        doc.text(r.val, colAmtX, rowY + 7.5, { align: 'right' });
        rowY += fh;
      });

      // Total Row
      const totalH = 16;
      doc.setFillColor(250, 248, 245);
      doc.setDrawColor(239, 236, 230);
      doc.rect(marginX, rowY, contentWidth, totalH, 'FD');
      doc.setDrawColor(30, 30, 30);
      doc.setLineWidth(0.7);
      doc.line(marginX, rowY, rightX, rowY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);
      doc.text('Total Amount Paid', colDescX, rowY + 10);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(110, 30, 42);
      doc.text(
        `$${Number(invoice.amountPaid).toFixed(2)} ${invoice.currency}`,
        colAmtX,
        rowY + 10.2,
        { align: 'right' }
      );

      // ── 5. Footer pinned near bottom of single A4 page ──
      doc.setDrawColor(230, 226, 220);
      doc.setLineWidth(0.35);
      doc.line(marginX, 268, rightX, 268);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(136, 136, 136);
      doc.text(
        'Thank you for booking with Stayz. This document serves as your official receipt.',
        marginX,
        275
      );
      doc.setFont('courier', 'normal');
      doc.text(invoice.invoiceNumber, rightX, 275, { align: 'right' });

      doc.save(`Invoice-${invoice.invoiceNumber || 'Stayz'}.pdf`);
      toast.success('Invoice PDF downloaded.');
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      toast.error('Failed to generate PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 sm:p-4 animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-[#E8E4DE] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-3.5 border-b border-[#EFECE6] bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E1E2A] bg-[#6E1E2A]/10 px-2.5 py-1 rounded-lg">
              Official Receipt
            </span>
            <span className="text-[12px] font-mono text-[#777]">
              {invoice?.invoiceNumber || 'Loading…'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isLoading || !invoice || isDownloading}
              className="px-4 py-2 rounded-xl bg-[#6E1E2A] text-white text-[12px] font-bold hover:bg-[#581822] transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Download size={14} />
              )}
              <span>{isDownloading ? 'Generating...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#888] hover:text-[#1E1E1E] hover:bg-white transition cursor-pointer"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Invoice Document Body */}
        <div className="p-6 sm:p-7 space-y-5 bg-white" id="printable-invoice">
          {isLoading ? (
            <div className="p-16 text-center space-y-3">
              <Loader2 size={32} className="animate-spin text-[#6E1E2A] mx-auto" />
              <p className="text-[13px] text-[#777]">Generating your official invoice…</p>
            </div>
          ) : isError || !invoice ? (
            <div className="p-12 text-center space-y-3">
              <AlertCircle size={32} className="text-red-500 mx-auto" />
              <p className="text-[14px] font-bold text-[#1E1E1E]">Invoice not available</p>
              <p className="text-[12px] text-[#777]">
                Unable to load invoice details for this reservation.
              </p>
            </div>
          ) : (
            <>
              {/* Document Header with Actual Stayz Logo */}
              <div className="invoice-header flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-[#1E1E1E]/10 pb-5">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <svg width="32" height="32" viewBox="0 0 30 30" fill="none" className="shrink-0">
                      <rect x="1" y="1" width="28" height="28" rx="5" stroke="#1E1E1E" strokeWidth="1.5" />
                      <path
                        d="M10 29V16C10 12.134 12.239 9 15 9C15 9 20 12.134 20 16V29"
                        stroke="#E8A838"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span
                      className="text-[24px] font-black text-[#1E1E1E] tracking-[-0.04em]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      stayz
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[#666]">Curated Stays &amp; Holiday Rentals</p>
                  <p className="text-[11px] text-[#888]">contact@stayz.com · www.stayz.com</p>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#6E1E2A] block">
                    Invoice / Facture
                  </span>
                  <p className="font-mono text-[15px] font-bold text-[#1E1E1E] mt-0.5">
                    {invoice.invoiceNumber}
                  </p>
                  <p className="text-[11px] text-[#666] mt-0.5">
                    Issued{' '}
                    {new Date(invoice.issueDate).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                  {/* Paid Seal */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold tracking-wider uppercase mt-2">
                    <CheckCircle2 size={12} className="text-emerald-600" />
                    <span>Paid in Full</span>
                  </div>
                </div>
              </div>

              {/* Billed To / Reservation Summary */}
              <div className="invoice-party-grid grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12px]">
                <div className="invoice-party-card bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#EFECE6]">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#888] block mb-1">
                    Billed To (Guest)
                  </span>
                  <p className="font-bold text-[13px] text-[#1E1E1E]">{invoice.guestName}</p>
                  <p className="text-[#666] truncate">{invoice.guestEmail}</p>
                  <p className="text-[#888] mt-1 text-[11px] font-mono">Booking #{invoice.bookingId}</p>
                </div>

                <div className="invoice-party-card bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#EFECE6]">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#888] block mb-1">
                    Accommodation &amp; Host
                  </span>
                  <p className="font-bold text-[13px] text-[#1E1E1E] truncate">
                    {invoice.accommodationTitle}
                  </p>
                  <p className="text-[#666] truncate">
                    {invoice.accommodationAddress}, {invoice.accommodationCity},{' '}
                    {invoice.accommodationCountry}
                  </p>
                  <p className="text-[#888] mt-1 text-[11px]">Hosted by {invoice.hostName}</p>
                </div>
              </div>

              {/* Stay Dates Box */}
              <div className="invoice-dates-grid p-3 rounded-2xl bg-white border border-[#E0DBD4] grid grid-cols-3 gap-3 text-center text-[12px]">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#888] block">Check-in</span>
                  <span className="font-bold text-[#1E1E1E]">{invoice.checkInDate}</span>
                </div>
                <div className="border-x border-[#EFECE6]">
                  <span className="text-[10px] font-bold uppercase text-[#888] block">Check-out</span>
                  <span className="font-bold text-[#1E1E1E]">{invoice.checkOutDate}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#888] block">Duration</span>
                  <span className="font-bold text-[#1E1E1E]">
                    {invoice.nights} night{invoice.nights !== 1 ? 's' : ''} ·{' '}
                    {invoice.numberOfGuests} guest{invoice.numberOfGuests !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="border border-[#EFECE6] rounded-2xl overflow-hidden">
                <table className="w-full text-[12px]">
                  <thead className="bg-[#FAF8F5] text-[#555] font-bold uppercase text-[10px] tracking-wider border-b border-[#EFECE6]">
                    <tr>
                      <th className="py-2.5 px-4 text-left">Description</th>
                      <th className="py-2.5 px-4 text-center">Nights</th>
                      <th className="py-2.5 px-4 text-right">Rate</th>
                      <th className="py-2.5 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE6]">
                    <tr>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#1E1E1E] block">
                          {invoice.accommodationTitle}
                        </span>
                        <span className="text-[11px] text-[#777]">
                          Accommodation nightly rate
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-[#555]">{invoice.nights}</td>
                      <td className="py-3 px-4 text-right text-[#555]">
                        ${Number(invoice.pricePerNight).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-[#1E1E1E]">
                        ${(Number(invoice.pricePerNight) * Number(invoice.nights)).toFixed(2)}
                      </td>
                    </tr>
                    {invoice.nonRefundable && (
                      <tr className="bg-[#FAF8F5]">
                        <td className="py-2 px-4 font-medium text-[#555]" colSpan={3}>
                          Non-refundable rate discount (10%)
                        </td>
                        <td className="py-2 px-4 text-right font-semibold text-[#6E1E2A]">
                          -$
                          {(
                            Number(invoice.pricePerNight) *
                            Number(invoice.nights) *
                            0.1
                          ).toFixed(2)}
                        </td>
                      </tr>
                    )}
                    {invoice.discountAmount != null && Number(invoice.discountAmount) > 0 && (
                      <tr className="bg-emerald-50/60">
                        <td className="py-2 px-4 font-medium text-emerald-900" colSpan={3}>
                          Stayz Apology Promo{invoice.couponCode ? ` (${invoice.couponCode})` : ''} (-10%)
                        </td>
                        <td className="py-2 px-4 text-right font-semibold text-emerald-800">
                          -${Number(invoice.discountAmount).toFixed(2)}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-2 px-4 text-[#666]" colSpan={3}>
                        Stayz Service &amp; Technology Fee
                      </td>
                      <td className="py-2 px-4 text-right text-[#555] font-medium">
                        Included
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-4 text-[#666]" colSpan={3}>
                        Occupancy Taxes &amp; Processing
                      </td>
                      <td className="py-2 px-4 text-right text-[#555] font-medium">Included</td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-[#FAF8F5] border-t-2 border-[#1E1E1E]">
                    <tr>
                      <td className="py-3 px-4 text-[13px] font-black text-[#1E1E1E]" colSpan={3}>
                        Total Amount Paid
                      </td>
                      <td
                        className="py-3 px-4 text-right text-[17px] font-black text-[#6E1E2A] whitespace-nowrap"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        ${Number(invoice.amountPaid).toFixed(2)} {invoice.currency}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Clean Footer note without "Charged to Card ending in" */}
              <div className="invoice-footer flex items-center justify-between gap-4 text-[11px] text-[#888] pt-4 border-t border-[#EFECE6]">
                <span>Thank you for booking with Stayz. This document serves as your official receipt.</span>
                <span className="font-mono whitespace-nowrap shrink-0">{invoice.invoiceNumber}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

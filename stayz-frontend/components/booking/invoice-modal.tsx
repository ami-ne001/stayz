'use client';

import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  Printer,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Building2,
  Calendar,
  Users,
} from 'lucide-react';
import { paymentsApi } from '@/lib/api/payments';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: number;
}

export function InvoiceModal({ isOpen, onClose, bookingId }: InvoiceModalProps) {
  const { data: invoice, isLoading, isError } = useQuery({
    queryKey: ['invoice', bookingId],
    queryFn: () => paymentsApi.getInvoice(bookingId),
    enabled: isOpen && !!bookingId,
  });

  if (!isOpen || typeof document === 'undefined') return null;

  // Bulletproof print method using an isolated hidden iframe
  // This guarantees only the invoice is printed (no background page, no blank preview)
  const handlePrint = () => {
    const invoiceEl = document.getElementById('printable-invoice');
    if (!invoiceEl) return;

    const fileName = `Invoice-${invoice?.invoiceNumber || 'Stayz'}`;
    const originalTitle = document.title;
    document.title = fileName;

    let iframe = document.getElementById('invoice-print-frame') as HTMLIFrameElement | null;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'invoice-print-frame';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    // Collect all stylesheets from head
    const styleTags = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${fileName}</title>
          ${styleTags}
          <style>
            @page {
              size: A4 portrait;
              margin: 0 !important; /* Removes browser top URL and header */
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              box-sizing: border-box;
            }
            html, body {
              background: #ffffff !important;
              color: #1E1E1E !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              margin: 0 !important;
              padding: 10mm 14mm !important;
              height: auto !important;
              overflow: hidden !important;
            }
            #printable-invoice {
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              page-break-after: avoid !important;
              break-after: avoid !important;
            }
            #printable-invoice > * + * {
              margin-top: 16px !important;
            }
            #printable-invoice table th,
            #printable-invoice table td {
              padding-top: 7px !important;
              padding-bottom: 7px !important;
            }
          </style>
        </head>
        <body>
          <div id="printable-invoice">
            ${invoiceEl.innerHTML}
          </div>
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      try {
        iframe?.contentWindow?.focus();
        iframe?.contentWindow?.print();
      } catch (e) {
        console.error('Print failed:', e);
      } finally {
        setTimeout(() => {
          document.title = originalTitle;
        }, 1000);
      }
    }, 250);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[#E8E4DE] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFECE6] bg-[#FAF8F5]">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-extrabold uppercase tracking-wider text-[#6E1E2A] bg-[#6E1E2A]/10 px-2.5 py-1 rounded-lg">
              Official Receipt
            </span>
            <span className="text-[12px] text-[#777]">
              {invoice?.invoiceNumber || 'Loading…'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={isLoading || !invoice}
              className="px-4 py-2 rounded-xl bg-[#6E1E2A] text-white text-[12px] font-bold hover:bg-[#581822] transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Printer size={14} />
              <span>Save to PDF / Print</span>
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
        <div className="p-6 sm:p-8 space-y-6 bg-white" id="printable-invoice">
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
              {/* Document Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-[#EFECE6] pb-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className="text-[26px] font-black text-[#1E1E1E] tracking-tight"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      stayz
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#E8A838]" />
                  </div>
                  <p className="text-[11px] text-[#888]">Luxury Stays &amp; Holiday Rentals</p>
                  <p className="text-[11px] text-[#888]">contact@stayz.com • www.stayz.com</p>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#888] block">
                    Invoice / Facture
                  </span>
                  <p className="font-mono text-[16px] font-bold text-[#1E1E1E]">
                    {invoice.invoiceNumber}
                  </p>
                  <p className="text-[12px] text-[#666] mt-0.5">
                    Date:{' '}
                    {new Date(invoice.issueDate).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                  {/* Paid Seal */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-black tracking-wider uppercase mt-2">
                    <CheckCircle2 size={13} className="text-emerald-600" />
                    <span>Paid in Full</span>
                  </div>
                </div>
              </div>

              {/* Billed To / Reservation Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-[12px]">
                <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#EFECE6]">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#888] block mb-1.5">
                    Billed To (Guest)
                  </span>
                  <p className="font-bold text-[14px] text-[#1E1E1E]">{invoice.guestName}</p>
                  <p className="text-[#666]">{invoice.guestEmail}</p>
                  <p className="text-[#888] mt-1 text-[11px]">Booking ID #{invoice.bookingId}</p>
                </div>

                <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#EFECE6]">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#888] block mb-1.5">
                    Accommodation &amp; Host
                  </span>
                  <p className="font-bold text-[14px] text-[#1E1E1E] truncate">
                    {invoice.accommodationTitle}
                  </p>
                  <p className="text-[#666] truncate">
                    {invoice.accommodationAddress}, {invoice.accommodationCity},{' '}
                    {invoice.accommodationCountry}
                  </p>
                  <p className="text-[#888] mt-1 text-[11px]">Host: {invoice.hostName}</p>
                </div>
              </div>

              {/* Stay Dates Box */}
              <div className="p-4 rounded-2xl bg-white border border-[#E0DBD4] grid grid-cols-3 gap-3 text-center text-[12px]">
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
                    {invoice.nights} night{invoice.nights !== 1 ? 's' : ''} •{' '}
                    {invoice.numberOfGuests} guest{invoice.numberOfGuests !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="border border-[#EFECE6] rounded-2xl overflow-hidden">
                <table className="w-full text-[12px]">
                  <thead className="bg-[#FAF8F5] text-[#555] font-bold uppercase text-[10px] tracking-wider border-b border-[#EFECE6]">
                    <tr>
                      <th className="py-3 px-4 text-left">Description</th>
                      <th className="py-3 px-4 text-center">Nights</th>
                      <th className="py-3 px-4 text-right">Rate</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE6]">
                    <tr>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#1E1E1E] block">
                          {invoice.accommodationTitle}
                        </span>
                        <span className="text-[11px] text-[#777]">
                          Standard rental accommodation
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center text-[#555]">{invoice.nights}</td>
                      <td className="py-3.5 px-4 text-right text-[#555]">
                        ${Number(invoice.pricePerNight).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-[#1E1E1E]">
                        ${(Number(invoice.pricePerNight) * Number(invoice.nights)).toFixed(2)}
                      </td>
                    </tr>
                    {invoice.nonRefundable && (
                      <tr className="bg-emerald-50/40">
                        <td className="py-2.5 px-4 font-medium text-emerald-800" colSpan={3}>
                          Non-refundable rate discount (10%)
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-700">
                          -$
                          {(
                            Number(invoice.pricePerNight) *
                            Number(invoice.nights) *
                            0.1
                          ).toFixed(2)}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-2.5 px-4 text-[#666]" colSpan={3}>
                        Stayz Service &amp; Technology Fee
                      </td>
                      <td className="py-2.5 px-4 text-right text-emerald-700 font-semibold">
                        Included
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 text-[#666]" colSpan={3}>
                        Occupancy Taxes &amp; Processing
                      </td>
                      <td className="py-2.5 px-4 text-right text-[#666]">Included</td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-[#FAF8F5] border-t-2 border-[#1E1E1E]">
                    <tr>
                      <td className="py-4 px-4 text-[13px] font-black text-[#1E1E1E]" colSpan={3}>
                        Total Amount Paid
                      </td>
                      <td
                        className="py-4 px-4 text-right text-[18px] font-black text-[#6E1E2A]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        ${Number(invoice.amountPaid).toFixed(2)} {invoice.currency}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Clean Footer note without "Charged to Card ending in" */}
              <div className="text-center text-[11px] text-[#888] pt-3 border-t border-[#EFECE6]">
                Thank you for booking with Stayz. This document serves as your official tax invoice
                and receipt of payment.
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

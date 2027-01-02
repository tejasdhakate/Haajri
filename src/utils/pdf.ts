import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { AdvanceEntry, AppSettings, AttendanceData, Worker } from '../types';
import { formatOtDays, formatShortDate, getDayTotal, getOtAmount, getWorkerRangeSummary } from './calc';

export type PeriodPreset = '1m' | '3m' | '6m' | '12m' | 'all' | 'custom';

export interface PeriodRange {
  startDate: string;
  endDate: string;
  label: string;
  fileSlug: string;
}

export function formatPdfMoney(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `-Rs. ${abs}` : `Rs. ${abs}`;
}

export function computePeriodRange(
  preset: PeriodPreset,
  anchorMonthKey: string,
  customStart: string,
  customEnd: string,
  allDates: string[]
): PeriodRange {
  const [y, m] = anchorMonthKey.split('-').map(Number);
  const endOfMonth = new Date(y, m, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (dt: Date) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;

  if (preset === 'custom') {
    const start = customStart || fmt(new Date(y, m - 1, 1));
    const end = customEnd || fmt(endOfMonth);
    const s = start <= end ? start : end;
    const e = start <= end ? end : start;
    return {
      startDate: s,
      endDate: e,
      label: `${formatShortDate(s)} - ${formatShortDate(e)}`,
      fileSlug: `${s}_to_${e}`,
    };
  }

  if (preset === 'all') {
    const sorted = [...allDates].sort();
    const first = sorted[0] || fmt(new Date(y, 0, 1));
    const last = sorted[sorted.length - 1] || fmt(endOfMonth);
    return {
      startDate: '',
      endDate: '9999-12-31',
      label: sorted.length ? `All Records (${formatShortDate(first)} - ${formatShortDate(last)})` : 'All Records',
      fileSlug: 'all-records',
    };
  }

  const monthsBack = preset === '1m' ? 1 : preset === '3m' ? 3 : preset === '6m' ? 6 : 12;
  const startStr = fmt(new Date(y, m - monthsBack, 1));
  const endStr = fmt(endOfMonth);
  const labelMap: Record<string, string> = {
    '1m': `1 Month (${formatShortDate(startStr)} - ${formatShortDate(endStr)})`,
    '3m': `3 Months (${formatShortDate(startStr)} - ${formatShortDate(endStr)})`,
    '6m': `6 Months (${formatShortDate(startStr)} - ${formatShortDate(endStr)})`,
    '12m': `12 Months (${formatShortDate(startStr)} - ${formatShortDate(endStr)})`,
  };

  return {
    startDate: startStr,
    endDate: endStr,
    label: labelMap[preset],
    fileSlug: `${preset}-${anchorMonthKey}`,
  };
}

async function saveOrSharePdf(
  doc: jsPDF,
  filename: string,
  shareTitle: string,
  shareText: string,
  mode: 'download' | 'share' = 'download'
) {
  if (Capacitor.isNativePlatform()) {
    const dataUri = doc.output('datauristring');
    const base64 = dataUri.split(',')[1];

    if (mode === 'share') {
      const saved = await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.Cache,
      });
      await Share.share({
        title: shareTitle,
        text: shareText,
        url: saved.uri,
        dialogTitle: 'Share PDF',
      });
      return filename;
    }

    const nativeBridge = (
      window as unknown as {
        AndroidPdfDownloader?: { savePdf: (fileName: string, base64Data: string) => string };
      }
    ).AndroidPdfDownloader;

    if (nativeBridge && typeof nativeBridge.savePdf === 'function') {
      const result = nativeBridge.savePdf(filename, base64);
      if (result && result.startsWith('OK:')) {
        return result.slice(3);
      }
      throw new Error(result || 'Download failed');
    }

    const folderPath = `Haajri/${filename}`;
    await Filesystem.writeFile({
      path: folderPath,
      data: base64,
      directory: Directory.Documents,
      recursive: true,
    });
    return `Documents/${folderPath}`;
  }
  doc.save(filename);
  return filename;
}

function addFooter(doc: jsPDF, siteName: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(140, 140, 150);
    const y = doc.internal.pageSize.getHeight() - 8;
    doc.text(`${siteName}  |  Generated on ${new Date().toLocaleDateString('en-IN')}`, 14, y);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - 14, y, { align: 'right' });
  }
}

/** 1. All-Workers Company Payroll Statement PDF */
export async function exportCompanyPayrollPdf(
  range: PeriodRange,
  workers: Worker[],
  attendance: AttendanceData,
  advances: AdvanceEntry[],
  settings: AppSettings,
  mode: 'download' | 'share' = 'download'
): Promise<string> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(9, 9, 11);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 34, pageWidth, 1.2, 'F');

  doc.setTextColor(250, 250, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(settings.siteName || 'Haajri Payroll', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(190, 190, 200);
  doc.text('Company Attendance, Overtime & Payroll Report', 14, 21);
  doc.text(`Period: ${range.label}`, 14, 27.5);

  doc.setTextColor(250, 250, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`${workers.length} Workers`, pageWidth - 14, 15, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(190, 190, 200);
  doc.text(`Shift: ${settings.shiftHours}h/day`, pageWidth - 14, 21, { align: 'right' });

  const summaries = workers.map((w) => ({
    worker: w,
    sum: getWorkerRangeSummary(w, range.startDate, range.endDate, attendance, advances, settings),
  }));

  const totals = summaries.reduce(
    (acc, r) => ({
      days: acc.days + r.sum.effectiveDays,
      otHrs: acc.otHrs + r.sum.otHours,
      base: acc.base + r.sum.basePay,
      otPay: acc.otPay + r.sum.otPay,
      adv: acc.adv + r.sum.advanceTotal,
      net: acc.net + r.sum.netPay,
    }),
    { days: 0, otHrs: 0, base: 0, otPay: 0, adv: 0, net: 0 }
  );

  // KPI cards
  const startY = 43;
  const gap = 4;
  const kpiW = (pageWidth - 28 - gap * 3) / 4;
  const kpis = [
    { label: 'TOTAL DAYS', value: `${totals.days}`, sub: `${workers.length} workers` },
    { label: 'BASE WAGES', value: formatPdfMoney(totals.base), sub: 'Attendance pay' },
    { label: 'OT / ADVANCES', value: formatPdfMoney(totals.otPay), sub: `Adv: -${formatPdfMoney(totals.adv)}` },
    { label: 'NET PAYABLE', value: formatPdfMoney(totals.net), sub: 'Total Payout', highlight: true },
  ];

  kpis.forEach((k, i) => {
    const x = 14 + i * (kpiW + gap);
    doc.setFillColor(k.highlight ? 254 : 246, k.highlight ? 243 : 246, k.highlight ? 199 : 247);
    doc.setDrawColor(k.highlight ? 245 : 228, k.highlight ? 158 : 228, k.highlight ? 11 : 231);
    doc.roundedRect(x, startY, kpiW, 20, 2.5, 2.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(113, 113, 122);
    doc.text(k.label, x + 3.5, startY + 5.8);
    doc.setFontSize(10.5);
    doc.setTextColor(9, 9, 11);
    doc.text(k.value, x + 3.5, startY + 12.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(82, 82, 91);
    doc.text(k.sub, x + 3.5, startY + 17.5);
  });

  autoTable(doc, {
    startY: startY + 28,
    head: [['Worker', 'Trade', 'Roji', 'Days (P/H/L/Hol)', 'OT (H | D)', 'Base Pay', 'OT Pay', 'Advance', 'Net Pay']],
    body: summaries.map(({ worker, sum }) => [
      worker.name,
      worker.trade,
      formatPdfMoney(worker.dailyWage),
      `${sum.effectiveDays} (${sum.present}/${sum.half}/${sum.leave}/${sum.holiday})`,
      `${sum.otHours}h | ${formatOtDays(sum.otHours, settings.shiftHours)}`,
      formatPdfMoney(sum.basePay),
      formatPdfMoney(sum.otPay),
      sum.advanceTotal > 0 ? formatPdfMoney(-sum.advanceTotal) : '-',
      formatPdfMoney(sum.netPay),
    ]),
    foot: [
      [
        'TOTAL',
        '',
        '',
        `${totals.days} d`,
        `${totals.otHrs}h | ${formatOtDays(totals.otHrs, settings.shiftHours)}`,
        formatPdfMoney(totals.base),
        formatPdfMoney(totals.otPay),
        formatPdfMoney(-totals.adv),
        formatPdfMoney(totals.net),
      ],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: 2.3,
      lineColor: [230, 230, 235],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [24, 24, 27], textColor: [250, 250, 250], fontSize: 7 },
    footStyles: { fillColor: [254, 243, 199], textColor: [9, 9, 11], fontStyle: 'bold', fontSize: 7.5 },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'center' },
      4: { halign: 'center' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right', textColor: [225, 29, 72] },
      8: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  addFooter(doc, settings.siteName || 'Haajri');
  const filename = `haajri-payroll-${range.fileSlug}.pdf`;
  return saveOrSharePdf(doc, filename, 'Haajri Payroll Report', `${settings.siteName} — ${range.label}`, mode);
}

/** 2. Direct Individual Worker Payment Slip PDF */
export async function exportWorkerPaymentSlipPdf(
  worker: Worker,
  range: PeriodRange,
  attendance: AttendanceData,
  advances: AdvanceEntry[],
  settings: AppSettings,
  mode: 'download' | 'share' = 'download'
): Promise<string> {
  const sum = getWorkerRangeSummary(worker, range.startDate, range.endDate, attendance, advances, settings);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const slipNo = `SLIP-${worker.id.toUpperCase()}-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}`;

  // Header
  doc.setFillColor(9, 9, 11);
  doc.rect(0, 0, pageWidth, 36, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 36, pageWidth, 1.4, 'F');

  doc.setTextColor(245, 158, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('PAYMENT SLIP / WAGE STATEMENT', 14, 11.5);

  doc.setTextColor(250, 250, 250);
  doc.setFontSize(17);
  doc.text(settings.siteName || 'Haajri', 14, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(195, 195, 205);
  doc.text(`Period: ${range.label}`, 14, 27.5);
  doc.text(`Slip Ref: ${slipNo}`, pageWidth - 14, 14, { align: 'right' });
  doc.text(`Issued: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - 14, 20.5, { align: 'right' });

  // Worker Details Box
  let y = 44;
  doc.setFillColor(246, 246, 247);
  doc.setDrawColor(228, 228, 231);
  doc.roundedRect(14, y, pageWidth - 28, 24, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(9, 9, 11);
  doc.text(worker.name, 19, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(82, 82, 91);
  doc.text(`Trade: ${worker.trade}   |   Site: ${worker.site}`, 19, y + 14.5);
  doc.text(`Phone: ${worker.phone || '-'}`, 19, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(9, 9, 11);
  doc.text(`Daily Roji: ${formatPdfMoney(worker.dailyWage)}`, pageWidth - 19, y + 10, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(82, 82, 91);
  doc.text(`OT Rate: ${worker.defaultOtMultiplier}x (${settings.shiftHours}h shift)`, pageWidth - 19, y + 16, {
    align: 'right',
  });

  // Earnings & Deductions Summary Table
  y += 31;
  autoTable(doc, {
    startY: y,
    head: [['EARNINGS / COMPONENT', 'DETAILS', 'AMOUNT']],
    body: [
      ['Base Attendance Wages', `${sum.present} Full + ${sum.half} Half (${sum.leave} Leave, ${sum.holiday} Hol)`, formatPdfMoney(sum.basePay)],
      ['Overtime (OT) Bonus', `${sum.otHours} hrs (${formatOtDays(sum.otHours, settings.shiftHours)})`, formatPdfMoney(sum.otPay)],
      ['Gross Earnings', 'Base + Overtime', formatPdfMoney(sum.grossPay)],
      ['Less: Advances / Kharchi', `${sum.matchedAdvances.length} advance entries`, formatPdfMoney(-sum.advanceTotal)],
    ],
    foot: [['NET PAYABLE AMOUNT (BAKI MILEGA)', `${sum.effectiveDays} effective days`, formatPdfMoney(sum.netPay)]],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3.2,
      lineColor: [228, 228, 231],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [24, 24, 27], textColor: [250, 250, 250], fontSize: 7.5 },
    footStyles: { fillColor: [254, 243, 199], textColor: [9, 9, 11], fontStyle: 'bold', fontSize: 9.5 },
    columnStyles: {
      2: { halign: 'right', fontStyle: 'bold', cellWidth: 38 },
    },
    margin: { left: 14, right: 14 },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 40) + 9;

  // Daily Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text(`Attendance & OT Breakdown (${sum.entries.length} days)`, 14, y);

  autoTable(doc, {
    startY: y + 3,
    head: [['Date', 'Status', 'Roji', 'OT Hrs', 'OT Pay', 'Total', 'Note']],
    body:
      sum.entries.length > 0
        ? sum.entries.map(({ date, record }) => {
            const label =
              record.status === 'present'
                ? 'Full Day'
                : record.status === 'half'
                ? 'Half Day'
                : record.status === 'holiday'
                ? 'Holiday'
                : 'Leave';
            const otAmt = getOtAmount(record, worker.dailyWage, settings.shiftHours);
            const total = getDayTotal(record, worker.dailyWage, settings.shiftHours);
            return [
              date,
              label,
              formatPdfMoney(record.wageAtTime || worker.dailyWage),
              record.otHours > 0 ? `${record.otHours}h (${formatOtDays(record.otHours, settings.shiftHours)})` : '-',
              otAmt > 0 ? formatPdfMoney(otAmt) : '-',
              formatPdfMoney(total),
              record.note || '',
            ];
          })
        : [['No entries in selected period', '-', '-', '-', '-', '-', '']],
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 7.6, cellPadding: 2.2, lineColor: [232, 232, 236], lineWidth: 0.2 },
    headStyles: { fillColor: [39, 39, 42], textColor: [250, 250, 250], fontSize: 7.2 },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'center' },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 30) + 10;

  if (sum.matchedAdvances.length > 0) {
    if (y > 240) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(24, 24, 27);
    doc.text('Advances / Kharchi Deducted', 14, y);
    autoTable(doc, {
      startY: y + 3,
      head: [['Date', 'Note', 'Amount']],
      body: sum.matchedAdvances.map((a) => [a.date, a.note || 'Advance', formatPdfMoney(-a.amount)]),
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 7.8, cellPadding: 2.2 },
      headStyles: { fillColor: [39, 39, 42], textColor: [250, 250, 250], fontSize: 7.2 },
      columnStyles: { 2: { halign: 'right', textColor: [225, 29, 72], fontStyle: 'bold', cellWidth: 34 } },
      margin: { left: 14, right: 14 },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 20) + 14;
  }

  // Signature block
  if (y > 255) {
    doc.addPage();
    y = 32;
  }
  doc.setDrawColor(161, 161, 170);
  doc.line(14, y + 12, 72, y + 12);
  doc.line(pageWidth - 72, y + 12, pageWidth - 14, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(82, 82, 91);
  doc.text('Worker Signature', 14, y + 17);
  doc.text('Authorised Signatory', pageWidth - 14, y + 17, { align: 'right' });

  addFooter(doc, settings.siteName || 'Haajri');
  const safeName = worker.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const filename = `payment-slip-${safeName}-${range.fileSlug}.pdf`;
  return saveOrSharePdf(doc, filename, `Payment Slip — ${worker.name}`, `${worker.name} payment slip (${range.label}): ${formatPdfMoney(sum.netPay)}`, mode);
}

'use client';
import { btnPrimary } from '@/components/admin/AdminUI';

/** The browser's print dialog also saves as PDF; the page title becomes the file name. */
export default function PrintButton() {
  return <button onClick={() => window.print()} className={btnPrimary}>Print / Save PDF</button>;
}

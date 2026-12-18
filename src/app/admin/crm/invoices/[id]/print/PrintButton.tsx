'use client';
export default function PrintButton() {
  return (
    <button onClick={() => window.print()} className="print:hidden inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#0056D2] hover:bg-[#0047B3]">
      🖨 Print / Save as PDF
    </button>
  );
}

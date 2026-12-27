'use client';
import { useState } from 'react';
import { btnGhost } from '@/components/admin/AdminUI';
import { inr } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';

export type Col = { name: string; kind?: 'text' | 'number' | 'money' | 'percent' };
type Cell = string | number | null;
const FIRST = 15;

/** A table with its own Excel (CSV) download. `total` adds up the number and money columns. */
export default function ReportTable({ title, file, cols, rows, total = false, empty = 'Nothing in this period.' }: { title: string; file: string; cols: Col[]; rows: Cell[][]; total?: boolean; empty?: string }) {
  const [all, setAll] = useState(false);
  const show = (v: Cell, c: Col) => (v === null || v === '' ? '–' : c.kind === 'money' ? inr(Number(v)) : c.kind === 'percent' ? `${v}%` : typeof v === 'number' ? v.toLocaleString('en-IN') : v);
  const right = (c: Col) => (c.kind && c.kind !== 'text' ? 'text-right tabular-nums whitespace-nowrap' : 'text-left');
  const sums = cols.map((c, i) => (c.kind === 'money' || c.kind === 'number' ? rows.reduce((s, r) => s + Number(r[i] ?? 0), 0) : null));
  return (
    <section className="bg-white rounded-2xl border border-[#E5E9F2] overflow-hidden">
      <header className="px-5 py-3 border-b border-[#E5E9F2] flex items-center justify-between gap-3"><h2 className="font-bold text-[#07133B]">{title}{rows.length > 0 && <span className="ml-2 text-xs font-normal text-gray-500">{rows.length}</span>}</h2>
        {rows.length > 0 && <button className={`${btnGhost} print:hidden`} onClick={() => downloadCsv(file, cols.map((c) => c.name), rows)}>Download Excel (CSV)</button>}</header>
      {rows.length === 0 ? <p className="px-5 py-8 text-center text-sm text-gray-500">{empty}</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-gray-500 border-b border-gray-100">{cols.map((c) => <th key={c.name} className={`px-4 py-2.5 font-semibold ${right(c)}`}>{c.name}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-50">{(all ? rows : rows.slice(0, FIRST)).map((r, i) => <tr key={i}>{cols.map((c, j) => <td key={c.name} className={`px-4 py-2.5 ${right(c)} ${j === 0 ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>{show(r[j], c)}</td>)}</tr>)}</tbody>
            {total && <tfoot><tr className="border-t border-[#E5E9F2] bg-[#F7F9FB] font-bold text-gray-900">{cols.map((c, j) => <td key={c.name} className={`px-4 py-2.5 ${right(c)}`}>{j === 0 ? 'Total' : sums[j] === null ? '' : show(sums[j], c)}</td>)}</tr></tfoot>}
          </table>
        </div>
      )}
      {rows.length > FIRST && <button className="print:hidden w-full border-t border-[#E5E9F2] py-2.5 text-sm font-semibold text-[#0056D2] hover:bg-[#F7F9FB]" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button>}
    </section>
  );
}

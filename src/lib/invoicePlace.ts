import type { Invoice } from './crm';
import { sameText } from './lists';
import { websitePrograms } from './listStore';
import { ANYWHERE, placeNames, placeOf, placeOptions, type BatchOption, type Place } from './places';
import { allStudents, listBatches } from './studentStore';

/** Which course, batch and shift each invoice is for: where its student is now, else the course written on its first item. */
export async function invoicePlaces(invoices: Pick<Invoice, 'id' | 'student_id' | 'lead_id' | 'items'>[]): Promise<{ options: BatchOption[]; places: Record<number, Place> }> {
  const [batches, students, programs] = await Promise.all([listBatches().catch(() => []), allStudents().catch(() => []), websitePrograms().catch(() => [])]);
  const options = placeOptions(programs, batches);
  const places = Object.fromEntries(invoices.map((i) => {
    const s = students.find((x) => (i.student_id ? x.id === i.student_id : !!i.lead_id && x.lead_id === i.lead_id)), at = placeOf(options, s);
    if (at.batch) return [i.id, at];
    const item = i.items[0]?.description ?? '', b = options.find((o) => sameText(o.name, item));
    return [i.id, b ? { course: b.course, batch: b.key, shift: '' } : { ...ANYWHERE, course: options.find((o) => sameText(o.course, item))?.course ?? '' }];
  }));
  return { options, places };
}

/** For one invoice, as lines to print. */
export async function invoicePlace(inv: Invoice): Promise<[string, string][]> {
  const { options, places } = await invoicePlaces([inv]), n = placeNames(options, places[inv.id]);
  return ([['Course', n.course], ['Batch', n.batch === n.course ? '' : n.batch], ['Shift', places[inv.id].shift === 'none' ? '' : n.shift]] as [string, string][]).filter(([, v]) => v);
}

import type { Session } from './access';
import { websitePrograms } from './listStore';
import { appConnected, appTests, type AppTest } from './lmsStudents';
import { placeOptions, type BatchOption } from './places';
import type { OfflineTest } from './students';
import { listBatches, listTestMarks, listTests } from './studentStore';

export type TestRow = OfflineTest & { taken: number; best: number | null; average: number | null };
export type TestBook = { tests: TestRow[]; app: AppTest[]; noApp: null | { connected: boolean; admin: boolean }; options: BatchOption[]; now: string; warning?: string };

/** Everything the Tests and Results pages show. */
export async function loadTests(who: Session): Promise<TestBook> {
  let tests: TestRow[] = [], options: BatchOption[] = [], warning: string | undefined;
  try {
    const [all, marks, batches, programs] = await Promise.all([listTests(), listTestMarks(), listBatches(), websitePrograms().catch(() => [])]);
    options = placeOptions(programs, batches);
    tests = all.map((t) => { const m = marks.filter((x) => x.test_id === t.id); return { ...t, course: t.course || (options.find((o) => o.key === String(t.batch_id))?.course ?? ''), taken: m.length, best: m.length ? Math.max(...m.map((x) => x.total)) : null, average: m.length ? Math.round((m.reduce((s, x) => s + x.total, 0) / m.length) * 10) / 10 : null }; });
  } catch (e) { warning = (e as Error).message; }
  const app = await appTests(), now = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 16).replace('T', ' ');
  return { tests, app: app ?? [], noApp: app ? null : { connected: appConnected(), admin: who.admin }, options, now, warning };
}

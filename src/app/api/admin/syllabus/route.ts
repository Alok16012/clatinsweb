import { adminHandler } from '@/lib/apiHelpers';
import { askSyllabus } from '@/lib/appSync';
import type { Ask } from '@/lib/syllabus';

/** One change to the subjects or a course's syllabus, answered with the new state: { courseId?, op, fields } or { upload }. */
export async function POST(req: Request) {
  return adminHandler(req, async (who) => {
    const { courseId, op, fields, upload } = await req.json() as Ask;
    return askSyllabus({ courseId, op, fields, upload, by: who.name });
  });
}

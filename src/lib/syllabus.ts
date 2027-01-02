/** Subjects and course syllabuses. They are kept in the app, which answers through appSync.ts. */

export type Subject = { id: string; name: string; description: string; icon: string; color: string; sort_order: number };
export type CourseRow = { id: string; name: string; subjects: number; chapters: number; topics: number };
export type SubjectsData = { subjects: Subject[]; courses: CourseRow[] };

export type NodeKind = 'module' | 'chapter' | 'lesson';
export type Node = { id: string; title: string };
export type Topic = Node & { chapter_id: string; body: string; video_url: string; notes_url: string; duration_min: number; is_free: number; notes_download: number };
/** A test on a chapter or topic; `at` is the chapter or topic. */
export type Attached = Node & { at: string };
export type CourseData = {
  course: { id: string; name: string }; subjects: { id: string; name: string }[];
  modules: Node[]; chapters: (Node & { module_id: string })[]; topics: Topic[];
  tests: (Node & { status: string; qcount: number })[]; chapterTests: Attached[]; topicTests: Attached[];
};

export type Ask = { courseId?: string; op?: string; fields?: Record<string, unknown>; upload?: { name: string; size: number }; by?: string };

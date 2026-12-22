import type { Batch } from '@/data/batches';
import type { Blog } from '@/data/blogs';
import type { Course } from '@/data/courses';
import type { Exam } from '@/data/exams';
import type { FacultyMember } from '@/data/faculty';

/**
 * Trimmed records for client components. Whatever a page passes to a client
 * component is sent to the visitor's phone, so lists carry only what cards show.
 */
function picker<T>() {
  return <K extends keyof T>(...keys: K[]) =>
    (row: T): Pick<T, K> => Object.fromEntries(keys.filter((k) => row[k] !== undefined).map((k) => [k, row[k]])) as Pick<T, K>;
}

export const courseCard = picker<Course>()('slug', 'title', 'category', 'icon', 'bg', 'tagline');
export const coursePlan = picker<Course>()('slug', 'title', 'category', 'icon', 'bg', 'tagline', 'color', 'duration', 'emi', 'features', 'fee', 'mode');
export const batchCard = picker<Batch>()('slug', 'courseSlug', 'name', 'batchType', 'chips', 'startDate', 'endDate', 'faculty', 'fee', 'originalFee', 'offer', 'seats', 'filled', 'language', 'status');
export const batchPrice = picker<Batch>()('slug', 'courseSlug', 'name', 'startDate', 'fee', 'originalFee', 'emi');
export const examCard = picker<Exam>()('slug', 'code', 'name', 'fullName', 'icon', 'duration', 'seats', 'importantDates');
export const facultyCard = picker<FacultyMember>()('slug', 'name', 'designation', 'photo', 'avatar', 'color');
export const blogCard = picker<Blog>()('slug', 'title', 'excerpt', 'category', 'categoryColor', 'author', 'date', 'readTime', 'tags');

export type CourseCard = ReturnType<typeof courseCard>;
export type CoursePlan = ReturnType<typeof coursePlan>;
export type BatchCard = ReturnType<typeof batchCard>;
export type BatchPrice = ReturnType<typeof batchPrice>;
export type ExamCard = ReturnType<typeof examCard>;
export type FacultyCard = ReturnType<typeof facultyCard>;
export type BlogCard = ReturnType<typeof blogCard>;

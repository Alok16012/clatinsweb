export const dynamic = "force-dynamic";
import { requirePage } from '@/lib/auth';
import { getCourses, getBatches, getCourseCategories } from '@/lib/getData';
import CourseTabsAdmin from './CourseTabsAdmin';

export default async function AdminCourses() {
  await requirePage('lms');
  const [courses, batches, categories] = await Promise.all([getCourses(), getBatches(), getCourseCategories()]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: '#1043E9' }}>Courses</h1>
          <p className="text-gray-500 text-sm mt-0.5">{courses.length} courses across {categories.length} categories</p>
      </div>
      <CourseTabsAdmin courses={courses} batches={batches} initialCategories={categories} />
    </div>
  );
}

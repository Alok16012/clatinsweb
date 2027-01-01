import { NextRequest, NextResponse } from 'next/server';
import { getFaculty } from '@/lib/getData';

export const dynamic = 'force-dynamic';

/** The teachers shown on the website. The app reads this and keeps the same list (public details only). */
export async function GET(req: NextRequest) {
  const faculty = await getFaculty();
  return NextResponse.json(faculty.map((f) => ({
    slug: f.slug, name: f.name, designation: f.designation, subject: f.subject, specialization: f.specialization, rating: f.rating, students: f.students, experience: f.experience,
    avatar: f.avatar, photo: f.photo ? new URL(f.photo, req.nextUrl.origin).href : '', color: f.color, bg: f.bg, tags: f.tags, bio: f.bio, education: f.education, achievements: f.achievements, courses: f.courses, expertise: f.expertise,
  })));
}

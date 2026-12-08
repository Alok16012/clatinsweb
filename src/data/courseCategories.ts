export interface CourseCategory {
  key: string;
  label: string;
  icon: string;
  color: string;
  accent: string;
  bg: string;
}

export const defaultCourseCategories: CourseCategory[] = [
  { key: 'offline', label: 'Offline Course', icon: '🏫', color: '#0E3A8A', accent: '#0056D2', bg: '#E7EEFF' },
  { key: 'online', label: 'Online Course', icon: '💻', color: '#6d28d9', accent: '#8b5cf6', bg: '#ede9fe' },
  { key: 'mentorship', label: 'Mentorship', icon: '🎯', color: '#065f46', accent: '#3FA9F5', bg: '#DCE6FF' },
  { key: 'mock', label: 'Mock Tests', icon: '📝', color: '#92400e', accent: '#f59e0b', bg: '#fef3c7' },
];

import {
  LayoutDashboard, GraduationCap, Users, School, BookOpen, CalendarCheck,
  ClipboardList, Wallet, Megaphone, CalendarDays,
} from 'lucide-react';

// Sidebar structure per role. `label: null` renders the group without a heading.
export const NAVIGATION = {
  admin: [
    { label: null, items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
    {
      label: 'People',
      items: [
        { to: '/admin/students', label: 'Students', icon: GraduationCap },
        { to: '/admin/teachers', label: 'Teachers', icon: Users },
      ],
    },
    {
      label: 'Academics',
      items: [
        { to: '/admin/classes', label: 'Classes', icon: School },
        { to: '/admin/subjects', label: 'Subjects', icon: BookOpen },
        { to: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
        { to: '/admin/exams', label: 'Exams and results', icon: ClipboardList },
      ],
    },
    { label: 'Finance', items: [{ to: '/admin/fees', label: 'Fees', icon: Wallet }] },
    { label: 'Communication', items: [{ to: '/admin/announcements', label: 'Announcements', icon: Megaphone }] },
  ],
  teacher: [
    { label: null, items: [{ to: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
    {
      label: 'My classes',
      items: [
        { to: '/teacher/students', label: 'Students', icon: GraduationCap },
        { to: '/teacher/attendance', label: 'Attendance', icon: CalendarCheck },
        { to: '/teacher/exams', label: 'Exams and marks', icon: ClipboardList },
        { to: '/teacher/timetable', label: 'Timetable', icon: CalendarDays },
      ],
    },
    { label: 'Communication', items: [{ to: '/teacher/announcements', label: 'Announcements', icon: Megaphone }] },
  ],
  student: [
    { label: null, items: [{ to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
    {
      label: 'My school',
      items: [
        { to: '/student/attendance', label: 'Attendance', icon: CalendarCheck },
        { to: '/student/results', label: 'Results', icon: ClipboardList },
        { to: '/student/fees', label: 'Fees', icon: Wallet },
      ],
    },
    { label: 'Communication', items: [{ to: '/student/announcements', label: 'Announcements', icon: Megaphone }] },
  ],
};

// Title for the browser tab: the nav item whose path matches the current URL
export const getPageTitle = (role, pathname) => {
  if (pathname === '/profile') return 'My profile';
  if (pathname.includes('/report-card/')) return 'Report card';
  const items = (NAVIGATION[role] || []).flatMap((section) => section.items);
  const match = items.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
  return match ? match.label : 'Dashboard';
};

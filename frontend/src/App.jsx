import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import PublicOnlyRoute from './components/routing/PublicOnlyRoute.jsx';
import RootRedirect from './components/routing/RootRedirect.jsx';
import Login from './pages/auth/Login.jsx';
import AdminDashboard from './pages/admin/Dashboard.jsx';
import Fees from './pages/admin/Fees.jsx';
import Students from './pages/students/Students.jsx';
import Attendance from './pages/attendance/Attendance.jsx';
import Subjects from './pages/subjects/Subjects.jsx';
import Teachers from './pages/teachers/Teachers.jsx';
import Classes from './pages/classes/Classes.jsx';
import ClassDetail from './pages/classes/ClassDetail.jsx';
import Exams from './pages/exams/Exams.jsx';
import ExamDetail from './pages/exams/ExamDetail.jsx';
import ReportCard from './pages/exams/ReportCard.jsx';
import Announcements from './pages/announcements/Announcements.jsx';
import TeacherDashboard from './pages/portal/TeacherDashboard.jsx';
import TeacherTimetable from './pages/portal/TeacherTimetable.jsx';
import StudentDashboard from './pages/portal/StudentDashboard.jsx';
import StudentAttendance from './pages/portal/StudentAttendance.jsx';
import StudentResults from './pages/portal/StudentResults.jsx';
import StudentFees from './pages/portal/StudentFees.jsx';
import Profile from './pages/shared/Profile.jsx';
import Forbidden from './pages/shared/Forbidden.jsx';
import NotFound from './pages/shared/NotFound.jsx';
import { ROLES } from './config/roles.js';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="classes" element={<Classes />} />
          <Route path="classes/:id" element={<ClassDetail />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="exams" element={<Exams />} />
          <Route path="exams/:id" element={<ExamDetail />} />
          <Route path="report-card/:examId/:studentId" element={<ReportCard />} />
          <Route path="fees" element={<Fees />} />
          <Route path="announcements" element={<Announcements />} />
        </Route>
      </Route>

      {/* Teacher */}
      <Route path="/teacher" element={<ProtectedRoute roles={[ROLES.TEACHER]} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TeacherDashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="exams" element={<Exams />} />
          <Route path="exams/:id" element={<ExamDetail />} />
          <Route path="report-card/:examId/:studentId" element={<ReportCard />} />
          <Route path="timetable" element={<TeacherTimetable />} />
          <Route path="announcements" element={<Announcements />} />
        </Route>
      </Route>

      {/* Student / parent */}
      <Route path="/student" element={<ProtectedRoute roles={[ROLES.STUDENT]} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="results" element={<StudentResults />} />
          <Route path="report-card/:examId/:studentId" element={<ReportCard />} />
          <Route path="fees" element={<StudentFees />} />
          <Route path="announcements" element={<Announcements />} />
        </Route>
      </Route>

      {/* Any signed-in role */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route path="/403" element={<Forbidden />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

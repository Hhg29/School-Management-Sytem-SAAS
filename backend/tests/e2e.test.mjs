// End-to-end API test: boots the real Express app against a real MongoDB and exercises every module.
//   npm test
// Uses MONGO_TEST_URI (default mongodb://127.0.0.1:27017/sms_e2e_test) and DROPS that database,
// so the database name must contain "test".
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'a_test_secret_that_is_long_enough_123456';
process.env.CORS_ORIGIN = 'http://localhost:5173';

const TEST_URI = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/sms_e2e_test';
if (!/test/i.test(new URL(TEST_URI).pathname)) {
  console.error('Refusing to run: the database name in MONGO_TEST_URI must contain "test" (this suite drops the database).');
  process.exit(1);
}
if (new Date().getUTCDate() === 1) {
  console.log('Skipped: this suite marks attendance for "today" and "yesterday" in the same month, so it cannot run on the 1st.');
  process.exit(0);
}
await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
await mongoose.connection.dropDatabase();
const M = await import('../models/index.js');
await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
const { default: app } = await import('../app.js');

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
let n = 0;
const ok = (name) => console.log(`  ✓ ${String(++n).padStart(2, '0')}. ${name}`);
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (res.status >= 500) throw new Error(`500 on ${method} ${path}: ${JSON.stringify(json).slice(0, 400)}`);
  return { status: res.status, json };
};
const expect = (r, status, label) => {
  if (r.status !== status) throw new Error(`${label}: expected ${status}, got ${r.status} -> ${JSON.stringify(r.json).slice(0, 400)}`);
};
const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const login = async (email, password) => { const r = await call('POST', '/auth/login', { body: { email, password } }); expect(r, 200, `login ${email}`); return r.json.token; };

try {
  // ------------------------------------------------------------------ bootstrap
  await M.User.create({ name: 'Admin', email: 'admin@school.com', password: 'admin123', role: 'admin' }); // exercises the real hashing hook
  const A = await login('admin@school.com', 'admin123'); ok('admin login against real DB (password hash hook works)');

  // ------------------------------------------------------------------ subjects
  let r = await call('POST', '/subjects', { token: A, body: { name: 'Mathematics', code: 'math' } }); expect(r, 201, 'subject'); const math = r.json.data._id;
  assert.equal(r.json.data.code, 'MATH');
  r = await call('POST', '/subjects', { token: A, body: { name: 'English', code: 'eng' } }); const eng = r.json.data._id;
  r = await call('POST', '/subjects', { token: A, body: { name: 'Science', code: 'MATH' } }); expect(r, 409, 'dup code'); ok('subjects: create + unique code 409');
  r = await call('POST', '/subjects', { token: A, body: { name: '' } }); expect(r, 400, 'validation'); ok('subjects: validation 400');
  r = await call('GET', '/subjects/not-an-id', { token: A }); expect(r, 400, 'bad id'); ok('invalid ObjectId -> 400');
  r = await call('GET', '/subjects/' + new mongoose.Types.ObjectId(), { token: A }); expect(r, 404, 'nf'); ok('unknown id -> 404');

  // ------------------------------------------------------------------ teachers
  const tBody = (id, first, email) => ({ employeeId: id, firstName: first, lastName: 'Teacher', gender: 'female', phone: '0301000000', subjects: [math], account: { email, password: 'teach123' } });
  r = await call('POST', '/teachers', { token: A, body: tBody('t-001', 'Sara', 'sara@school.com') }); expect(r, 201, 'teacher1'); const T1 = r.json.data._id; assert.equal(r.json.data.employeeId, 'T-001'); assert.equal(r.json.data.user.email, 'sara@school.com');
  r = await call('POST', '/teachers', { token: A, body: tBody('t-002', 'Hina', 'hina@school.com') }); const T2 = r.json.data._id;
  r = await call('POST', '/teachers', { token: A, body: tBody('t-003', 'Nida', 'nida@school.com') }); const T3 = r.json.data._id;
  r = await call('POST', '/teachers', { token: A, body: tBody('T-001', 'Dup', 'dup@school.com') }); expect(r, 409, 'dup employee');
  assert.equal(await M.User.exists({ email: 'dup@school.com' }), null); ok('teachers: create with login, duplicate rolls back the orphan user');
  r = await call('POST', '/teachers', { token: A, body: { ...tBody('t-009', 'X', 'sara@school.com') } }); expect(r, 409, 'dup email'); ok('teachers: duplicate login email -> 409');
  r = await call('GET', '/teachers?search=hina', { token: A }); assert.equal(r.json.data.length, 1); assert.equal(r.json.pagination.total, 1); ok('teachers: search + pagination meta');
  const tok = { T1: await login('sara@school.com', 'teach123'), T2: await login('hina@school.com', 'teach123'), T3: await login('nida@school.com', 'teach123') };

  // ------------------------------------------------------------------ classes
  r = await call('POST', '/classes', { token: A, body: { name: 'Grade 5', section: 'a', academicYear: '2026-2027', capacity: 3, classTeacher: T1, subjects: [{ subject: math, teacher: T1 }, { subject: eng, teacher: T2 }] } });
  expect(r, 201, 'class'); const C = r.json.data._id; assert.equal(r.json.data.section, 'A');
  r = await call('POST', '/classes', { token: A, body: { name: 'Grade 5', section: 'A', academicYear: '2026-2027' } }); expect(r, 409, 'dup class'); ok('classes: create + duplicate 409');
  r = await call('POST', '/classes', { token: A, body: { name: 'Grade 6', section: 'A', academicYear: '2026-2027', subjects: [{ subject: math }, { subject: math }] } }); expect(r, 400, 'dup subject in class'); ok('classes: duplicate subject in class -> 400 (model hook error is a 400, not 500)');
  r = await call('POST', '/classes', { token: A, body: { name: 'Grade 6', section: 'B', academicYear: '2026-2027' } }); const C6 = r.json.data._id;
  let t1 = await M.Teacher.findById(T1), t2 = await M.Teacher.findById(T2);
  assert.ok(t1.classes.map(String).includes(C)); assert.ok(t2.classes.map(String).includes(C)); ok('classes: Teacher.classes auto-synced from class assignments');

  r = await call('PUT', `/classes/${C}/timetable`, { token: A, body: { timetable: [{ day: 'monday', periods: [
    { subject: math, teacher: T1, startTime: '08:00', endTime: '08:45', room: '101' }, { subject: eng, teacher: T2, startTime: '08:45', endTime: '09:30' }] }] } });
  expect(r, 200, 'timetable'); assert.equal(r.json.data.timetable[0].periods.length, 2);
  r = await call('PUT', `/classes/${C}/timetable`, { token: A, body: { timetable: [{ day: 'monday', periods: [{ subject: math, startTime: '10:00', endTime: '09:00' }] }] } }); expect(r, 400, 'bad period'); ok('timetable: set + end-before-start rejected');
  const sci = (await call('POST', '/subjects', { token: A, body: { name: 'Science', code: 'SCI' } })).json.data._id;
  r = await call('PUT', `/classes/${C}/timetable`, { token: A, body: { timetable: [{ day: 'tuesday', periods: [{ subject: sci, startTime: '08:00', endTime: '09:00' }] }] } }); expect(r, 400, 'foreign subject'); ok('timetable: subject must belong to the class');
  r = await call('GET', '/teachers/me/timetable', { token: tok.T1 }); expect(r, 200, 'my timetable'); assert.equal(r.json.data.monday.length, 1); assert.equal(r.json.data.monday[0].subject.code, 'MATH'); ok('teacher sees own timetable only');

  // ------------------------------------------------------------------ students
  const stu = (i, extra = {}) => ({ admissionNumber: `adm-00${i}`, rollNumber: String(i), firstName: ['Ali', 'Sara', 'Omar', 'Zain'][i - 1], lastName: 'Khan', gender: 'male', dateOfBirth: `2015-05-0${i}`, class: C, guardian: { name: 'Mr Khan', phone: `030012345${i}` }, ...extra });
  r = await call('POST', '/students', { token: A, body: stu(1, { account: { email: 's1@school.com', password: 'stud123' } }) }); expect(r, 201, 's1'); const S1 = r.json.data._id;
  r = await call('POST', '/students', { token: A, body: stu(2, { account: { email: 's2@school.com', password: 'stud123' } }) }); const S2 = r.json.data._id;
  r = await call('POST', '/students', { token: A, body: stu(3) }); const S3 = r.json.data._id;
  r = await call('POST', '/students', { token: A, body: stu(4) }); expect(r, 409, 'full'); assert.match(r.json.message, /full/); ok('students: create x3, 4th rejected - class full (capacity 3)');
  r = await call('POST', '/students', { token: A, body: { ...stu(1), firstName: 'Dup', class: C6 } }); expect(r, 409, 'dup admission'); ok('students: duplicate admission number -> 409');
  r = await call('POST', '/students', { token: A, body: { ...stu(2), admissionNumber: 'ADM-777', class: C6, account: { email: 'a@b.com', password: 'abcdef' } } }); expect(r, 201, 'other class'); const S6 = r.json.data._id;
  r = await call('POST', '/students', { token: A, body: { ...stu(2), admissionNumber: 'ADM-778', rollNumber: '2', class: C6 } }); expect(r, 409, 'dup roll'); ok('students: duplicate roll number inside a class -> 409');
  r = await call('POST', '/students', { token: A, body: { ...stu(4), admissionNumber: 'ADM-779', class: C6, account: { email: 's1@school.com', password: 'abcdef' } } }); expect(r, 409, 'dup login'); assert.equal(await M.Student.exists({ admissionNumber: 'ADM-779' }), null); ok('students: duplicate login email -> 409, no orphan student');
  r = await call('POST', '/students', { token: A, body: { firstName: 'x' } }); expect(r, 400, 'validation'); assert.ok(r.json.errors.length >= 4); ok('students: validation returns field errors');

  r = await call('GET', '/students?search=ali khan', { token: A }); assert.equal(r.json.data.length, 1); ok('students: full-name search works');
  r = await call('GET', `/students?class=${C}&limit=2&page=2`, { token: A }); assert.equal(r.json.data.length, 1); assert.equal(r.json.pagination.pages, 2); ok('students: class filter + pagination');
  r = await call('GET', '/students', { token: tok.T1 }); assert.equal(r.json.pagination.total, 3); ok('teacher lists only students of own classes');
  r = await call('GET', '/students', { token: tok.T3 }); assert.equal(r.json.pagination.total, 0); r = await call('GET', `/students?class=${C}`, { token: tok.T3 }); expect(r, 403, 'foreign class'); ok('teacher without the class: empty list / 403');
  const SS1 = await login('s1@school.com', 'stud123'), SS2 = await login('s2@school.com', 'stud123');
  r = await call('GET', '/students', { token: SS1 }); expect(r, 403, 'student list'); r = await call('GET', `/students/${S1}`, { token: SS1 }); expect(r, 200, 'own'); r = await call('GET', `/students/${S2}`, { token: SS1 }); expect(r, 403, 'other student'); ok('student: own record only');
  r = await call('PUT', `/students/${S1}`, { token: A, body: { firstName: 'Aly', guardian: { name: 'Mr K', phone: '0311' } } }); expect(r, 200, 'update'); assert.equal(r.json.data.fullName, 'Aly Khan');
  assert.equal((await M.User.findById(r.json.data.user._id)).name, 'Aly Khan'); ok('students: update also syncs the login name');
  r = await call('PUT', `/students/${S1}`, { token: tok.T1, body: { firstName: 'Hack' } }); expect(r, 403, 'teacher update'); ok('teacher cannot edit students');

  // ------------------------------------------------------------------ attendance
  const today = day(0), yday = day(-1);
  const sheet = (statuses) => [S1, S2, S3].map((s, i) => ({ student: s, status: statuses[i] }));
  r = await call('POST', '/attendance', { token: tok.T1, body: { classId: C, date: day(1), records: sheet(['present', 'present', 'present']) } }); expect(r, 400, 'future'); ok('attendance: future date rejected');
  r = await call('POST', '/attendance', { token: tok.T3, body: { classId: C, date: today, records: sheet(['present', 'present', 'present']) } }); expect(r, 403, 'other teacher'); ok('attendance: teacher of another class -> 403');
  r = await call('POST', '/attendance', { token: tok.T1, body: { classId: C, date: today, records: [{ student: S6, status: 'present' }] } }); expect(r, 400, 'not in class'); ok('attendance: student from another class rejected');
  r = await call('POST', '/attendance', { token: tok.T1, body: { classId: C, date: yday, records: sheet(['present', 'absent', 'late']) } }); expect(r, 201, 'mark yday');
  r = await call('POST', '/attendance', { token: tok.T1, body: { classId: C, date: today, records: sheet(['present', 'present', 'absent']) } }); expect(r, 201, 'mark today'); assert.equal(r.json.data.summary.present, 2);
  r = await call('POST', '/attendance', { token: tok.T1, body: { classId: C, date: today, records: sheet(['present', 'present', 'present']) } }); expect(r, 200, 'overwrite'); assert.equal(await M.Attendance.countDocuments({ class: C }), 2);
  r = await call('POST', '/attendance', { token: tok.T1, body: { classId: C, date: today, records: sheet(['present', 'present', 'absent']) } }); ok('attendance: mark, overwrite same day (no duplicate sheet)');
  r = await call('GET', `/attendance/sheet?classId=${C}&date=${today}`, { token: tok.T1 }); assert.equal(r.json.data.marked, true); assert.equal(r.json.data.students.find((x) => x.student._id === S3).status, 'absent');
  r = await call('GET', `/attendance/sheet?classId=${C}&date=${day(-5)}`, { token: tok.T1 }); assert.equal(r.json.data.marked, false); assert.equal(r.json.data.students[0].status, null); ok('attendance: sheet shows saved status / null when unmarked');
  r = await call('GET', `/attendance/class-summary?classId=${C}`, { token: A }); expect(r, 200, 'class summary');
  const pct = Object.fromEntries(r.json.data.students.map((x) => [x.student._id, x.percentage]));
  assert.equal(pct[S1], 100); assert.equal(pct[S2], 50); assert.equal(pct[S3], 50); assert.equal(r.json.data.daysMarked, 2); ok('attendance: monthly % (late counts as attended): 100 / 50 / 50');
  r = await call('GET', `/attendance/student/${S1}`, { token: SS1 }); expect(r, 200, 'own att'); assert.equal(r.json.data.summary.percentage, 100); assert.equal(r.json.data.days.length, 2);
  r = await call('GET', `/attendance/student/${S2}`, { token: SS1 }); expect(r, 403, 'other att'); ok('attendance: student sees own days, not others');

  // ------------------------------------------------------------------ exams & results
  r = await call('POST', '/exams', { token: tok.T1, body: { name: 'Mid-Term', class: C, subjects: [{ subject: sci, totalMarks: 100, passingMarks: 33 }] } }); expect(r, 400, 'foreign subj exam');
  r = await call('POST', '/exams', { token: tok.T1, body: { name: 'Mid-Term', class: C, subjects: [{ subject: math, totalMarks: 100, passingMarks: 33 }, { subject: eng, totalMarks: 50, passingMarks: 20 }] } }); expect(r, 201, 'exam'); const E = r.json.data._id; assert.equal(r.json.data.academicYear, '2026-2027');
  r = await call('POST', '/exams', { token: tok.T3, body: { name: 'Sneaky', class: C, subjects: [{ subject: math, totalMarks: 100, passingMarks: 33 }] } }); expect(r, 403, 'foreign teacher exam'); ok('exams: create (teacher of class), subject/class validation, foreign teacher 403');

  const entry = (s, m, e) => ({ student: s, marks: [...(m !== null ? [{ subject: math, obtainedMarks: m }] : []), ...(e !== null ? [{ subject: eng, obtainedMarks: e }] : [])] });
  r = await call('PUT', `/results/exam/${E}`, { token: tok.T2, body: { entries: [entry(S1, 90, null)] } }); expect(r, 403, 'wrong subject'); ok('results: subject teacher cannot enter another teacher\'s subject');
  r = await call('PUT', `/results/exam/${E}`, { token: tok.T2, body: { entries: [entry(S1, null, 45), entry(S2, null, 40)] } }); expect(r, 200, 'english marks');
  r = await call('PUT', `/results/exam/${E}`, { token: tok.T1, body: { entries: [entry(S1, 90, null), entry(S2, 30, null), entry(S3, 60, 30)] } }); expect(r, 200, 'class teacher marks');
  r = await call('PUT', `/results/exam/${E}`, { token: tok.T1, body: { entries: [entry(S1, 101, null)] } }); expect(r, 400, 'over total'); ok('results: merge per-subject entries; marks above total rejected');
  r = await call('GET', `/results/exam/${E}`, { token: A }); expect(r, 200, 'exam results');
  const byId = Object.fromEntries(r.json.data.map((x) => [x.student._id, x]));
  assert.equal(byId[S1].totalObtained, 135); assert.equal(byId[S1].percentage, 90); assert.equal(byId[S1].grade, 'A+'); assert.equal(byId[S1].rank, 1);
  assert.equal(byId[S2].result, 'fail'); assert.equal(byId[S2].grade, 'F'); assert.equal(byId[S3].grade, 'C'); assert.equal(byId[S3].rank, 2); assert.equal(byId[S2].rank, 3);
  assert.equal(r.json.stats.passed, 2); assert.equal(r.json.stats.passRate, 66.67); ok('results: auto total/percentage/grade/pass-fail, ranking and class stats');
  r = await call('GET', `/results/exam/${E}/sheet`, { token: tok.T2 }); assert.deepEqual(r.json.data.editableSubjects, [eng]); assert.equal(r.json.data.students.length, 3); ok('results: marks-entry sheet lists editable subjects per teacher');
  r = await call('PUT', `/exams/${E}`, { token: A, body: { subjects: [{ subject: math, totalMarks: 50, passingMarks: 10 }] } }); expect(r, 409, 'locked'); ok('exams: subjects locked once marks exist');

  r = await call('GET', `/results/report-card/${E}/${S1}`, { token: SS1 }); expect(r, 403, 'unpublished'); ok('report card hidden from student until published');
  r = await call('PATCH', `/exams/${E}/publish`, { token: tok.T1, body: { isPublished: true } }); expect(r, 403, 'teacher publish');
  r = await call('PATCH', `/exams/${E}/publish`, { token: A, body: { isPublished: true } }); expect(r, 200, 'publish');
  r = await call('GET', `/results/report-card/${E}/${S1}`, { token: SS1 }); expect(r, 200, 'report card'); const rc = r.json.data;
  assert.equal(rc.summary.percentage, 90); assert.equal(rc.summary.rank, 1); assert.equal(rc.summary.classSize, 3); assert.equal(rc.summary.complete, true); assert.equal(rc.subjects.length, 2); assert.equal(rc.subjects[0].subject.name, 'Mathematics'); assert.equal(rc.class.name, 'Grade 5'); assert.equal(rc.summary.remark, 'Outstanding');
  r = await call('GET', `/results/report-card/${E}/${S2}`, { token: SS1 }); expect(r, 403, 'other card'); ok('report card: full payload for own child, 403 for someone else');
  r = await call('GET', `/results/student/${S1}`, { token: SS1 }); assert.equal(r.json.count, 1); ok('student results list (published only)');

  // ------------------------------------------------------------------ fees
  r = await call('POST', '/fees/generate', { token: A, body: { classId: C, month: 12, year: 2026, dueDate: day(-30) } }); expect(r, 404, 'no structure'); ok('fees: generate without structure -> 404');
  r = await call('POST', '/fees/structures', { token: A, body: { class: C, items: [{ title: 'Tuition', amount: 5000 }, { title: 'Lab', amount: 500, frequency: 'monthly' }, { title: 'Annual fund', amount: 2000, frequency: 'annual' }] } }); expect(r, 201, 'structure');
  r = await call('POST', '/fees/generate', { token: A, body: { classId: C, month: 12, year: 2026, dueDate: day(-30) } }); expect(r, 201, 'generate'); assert.equal(r.json.data.created, 3);
  r = await call('POST', '/fees/generate', { token: A, body: { classId: C, month: 12, year: 2026, dueDate: day(-30) } }); assert.equal(r.json.data.created, 0); assert.equal(r.json.data.skipped, 3); ok('fees: bulk-generate invoices from structure; re-run is idempotent');
  r = await call('GET', `/fees?student=${S1}`, { token: A }); const f1 = r.json.data[0]; assert.equal(f1.netAmount, 5500); assert.equal(f1.status, 'unpaid'); assert.match(f1.invoiceNumber, /^INV-/);
  r = await call('POST', `/fees/${f1._id}/payments`, { token: A, body: { amount: 2000, method: 'cash' } }); expect(r, 201, 'partial'); assert.equal(r.json.data.status, 'partial'); assert.equal(r.json.data.balance, 3500); const pay1 = r.json.receipt._id;
  r = await call('POST', `/fees/${f1._id}/payments`, { token: A, body: { amount: 9999 } }); expect(r, 400, 'overpay');
  r = await call('POST', `/fees/${f1._id}/payments`, { token: SS1, body: { amount: 1 } }); expect(r, 403, 'student pays');
  r = await call('POST', `/fees/${f1._id}/payments`, { token: A, body: { amount: 3500, method: 'bank_transfer', reference: 'TX1' } }); assert.equal(r.json.data.status, 'paid');
  r = await call('POST', `/fees/${f1._id}/payments`, { token: A, body: { amount: 1 } }); expect(r, 409, 'already paid'); ok('fees: partial -> paid, overpayment 400, paid invoice 409, student cannot pay');
  r = await call('GET', '/fees?defaulters=true', { token: A }); assert.equal(r.json.pagination.total, 2); assert.ok(r.json.data.every((f) => f.status !== 'paid')); ok('fees: defaulters filter (unpaid/partial + past due)');
  r = await call('GET', `/fees/summary?class=${C}`, { token: A }); const sm = r.json.data; assert.equal(sm.billed, 16500); assert.equal(sm.collected, 5500); assert.equal(sm.outstanding, 11000); assert.equal(sm.overdue.invoices, 2); assert.equal(sm.collectionRate, 33.33); ok('fees: summary totals');
  r = await call('GET', '/fees', { token: SS1 }); assert.equal(r.json.pagination.total, 1); const s2fee = (await call('GET', `/fees?student=${S2}`, { token: A })).json.data[0]._id;
  r = await call('GET', `/fees/${s2fee}`, { token: SS1 }); expect(r, 403, 'foreign invoice'); r = await call('GET', `/fees/${f1._id}`, { token: SS1 }); expect(r, 200, 'own invoice'); assert.equal(r.json.data.payments.length, 2); ok('fees: student sees only own invoices');
  r = await call('DELETE', `/fees/${f1._id}`, { token: A }); expect(r, 409, 'delete paid'); r = await call('DELETE', `/fees/${f1._id}/payments/${pay1}`, { token: A }); assert.equal(r.json.data.status, 'partial'); assert.equal(r.json.data.balance, 2000); ok('fees: delete blocked while payments exist; void payment recalculates status');
  r = await call('PUT', `/fees/${f1._id}`, { token: A, body: { discount: 5000 } }); expect(r, 400, 'discount below paid'); r = await call('PUT', `/fees/${f1._id}`, { token: A, body: { discount: 500 } }); assert.equal(r.json.data.netAmount, 5000); ok('fees: cannot discount below amount already paid');
  r = await call('POST', '/fees', { token: A, body: { student: S3, title: 'Trip', dueDate: day(30), items: [{ title: 'Trip', amount: 1200 }] } }); expect(r, 201, 'single invoice'); assert.equal(r.json.data.class._id, C); ok('fees: single invoice, class snapshot taken from student');

  // ------------------------------------------------------------------ announcements
  const post = (body) => call('POST', '/announcements', { token: A, body });
  await post({ title: 'For students', content: 'x', audience: ['student'] });
  await post({ title: 'For teachers', content: 'x', audience: ['teacher'] });
  await post({ title: 'Everyone', content: 'x', isPinned: true });
  await post({ title: 'Expired', content: 'x', expiresAt: '2020-01-01' });
  await post({ title: 'Other class', content: 'x', class: C6 });
  const titles = async (t) => (await call('GET', '/announcements', { token: t })).json.data.map((a) => a.title).sort();
  assert.deepEqual(await titles(SS1), ['Everyone', 'For students']);
  assert.deepEqual(await titles(tok.T1), ['Everyone', 'For teachers']);
  assert.equal((await titles(A)).length, 5); ok('announcements: audience, class targeting and expiry filtered per role');
  r = await call('POST', '/announcements', { token: tok.T1, body: { title: 'x', content: 'y' } }); expect(r, 403, 'teacher post'); ok('announcements: only admin can post');

  // ------------------------------------------------------------------ dashboards
  r = await call('GET', '/dashboard/admin', { token: A }); expect(r, 200, 'admin dash'); const d = r.json.data;
  assert.equal(d.kpis.totalStudents, 4); assert.equal(d.kpis.totalTeachers, 3); assert.equal(d.kpis.totalClasses, 2); assert.equal(d.kpis.classesMarkedToday, 1);
  assert.equal(d.kpis.feesCollected, 3500); assert.equal(d.kpis.feesCollectedThisMonth, 3500); assert.equal(d.kpis.feesOutstanding, 13700);
  assert.equal(d.kpis.feesOverdue.invoices, 3); assert.equal(d.kpis.feesOverdue.amount, 12500);
  assert.equal(d.kpis.attendanceToday, 66.67); assert.equal(d.kpis.attendanceThisMonth, 66.67);
  assert.equal(d.charts.feeCollectionTrend.length, 6); assert.equal(d.charts.feeCollectionTrend[5].collected, 3500); assert.equal(d.charts.feeCollectionTrend[0].collected, 0);
  assert.equal(d.charts.attendanceTrend.length, 7); assert.equal(d.charts.attendanceTrend[6].percentage, 66.67); assert.equal(d.charts.attendanceTrend[5].percentage, 66.67); assert.equal(d.charts.attendanceTrend[0].percentage, null);
  assert.equal(d.charts.studentsPerClass.length, 2); assert.equal(d.charts.studentsPerClass.find((x) => x.name === 'Grade 5 - A').students, 3);
  assert.ok(d.charts.feeStatus.length >= 2); assert.equal(d.announcements.length, 5); ok('dashboard/admin: KPIs, 6-month fee trend, 7-day attendance trend, per-class counts');

  r = await call('GET', '/dashboard/teacher', { token: tok.T1 }); expect(r, 200, 'teacher dash');
  assert.equal(r.json.data.stats.classes, 1); assert.equal(r.json.data.stats.students, 3); assert.equal(r.json.data.stats.attendanceMarkedToday, 1);
  assert.equal(r.json.data.classes[0].isClassTeacher, true); assert.equal(r.json.data.classes[0].attendanceToday, 66.67); assert.ok(Array.isArray(r.json.data.todaySchedule));
  r = await call('GET', '/dashboard/teacher', { token: SS1 }); expect(r, 403, 'student on teacher dash');
  r = await call('GET', '/dashboard/student', { token: SS1 }); expect(r, 200, 'student dash'); const sd = r.json.data;
  assert.equal(sd.attendance.percentage, 100); assert.equal(sd.fees.outstanding, 1500); assert.equal(sd.fees.openInvoices, 1); assert.equal(sd.latestResult.percentage, 90); assert.ok(sd.fees.nextDue); assert.equal(sd.announcements.length, 2); ok('dashboard/teacher + dashboard/student with role guards');

  // ------------------------------------------------------------------ users admin
  r = await call('GET', '/users?role=teacher', { token: A }); assert.equal(r.json.pagination.total, 3);
  const t3user = (await M.Teacher.findById(T3)).user.toString();
  r = await call('PUT', `/users/${t3user}/password`, { token: A, body: { newPassword: 'fresh123' } }); expect(r, 200, 'reset pw');
  await new Promise((res) => setTimeout(res, 1100));
  r = await call('GET', '/auth/me', { token: tok.T3 }); expect(r, 401, 'old token after reset'); await login('nida@school.com', 'fresh123'); ok('users: admin password reset signs the user out and new password works');
  r = await call('PUT', `/users/${t3user}/status`, { token: A, body: { isActive: false } }); expect(r, 200, 'deactivate');
  r = await call('POST', '/auth/login', { body: { email: 'nida@school.com', password: 'fresh123' } }); expect(r, 403, 'deactivated login');
  const adminId = (await M.User.findOne({ role: 'admin' }))._id;
  r = await call('PUT', `/users/${adminId}/status`, { token: A, body: { isActive: false } }); expect(r, 400, 'self deactivate'); ok('users: deactivate blocks login; cannot deactivate yourself');

  // ------------------------------------------------------------------ deletes & cascades
  const t2user = (await M.Teacher.findById(T2)).user.toString();
  r = await call('DELETE', `/teachers/${T2}`, { token: A }); expect(r, 200, 'delete teacher');
  const cls = await M.Class.findById(C);
  assert.equal(cls.subjects.find((x) => String(x.subject) === eng).teacher, undefined);
  assert.equal(cls.timetable[0].periods.find((p) => String(p.subject) === eng).teacher, undefined);
  assert.equal(String(cls.timetable[0].periods.find((p) => String(p.subject) === math).teacher), T1);
  assert.equal(await M.User.exists({ _id: t2user }), null); r = await call('GET', '/auth/me', { token: tok.T2 }); expect(r, 401, 'deleted login'); ok('delete teacher: unassigned from class subjects + timetable, login removed');

  const s2user = (await M.Student.findById(S2)).user.toString();
  r = await call('DELETE', `/students/${S3}`, { token: A }); expect(r, 200, 'delete s3');
  r = await call('DELETE', `/students/${S2}`, { token: A }); expect(r, 200, 'delete s2');
  assert.equal(await M.ExamResult.countDocuments({ student: { $in: [S2, S3] } }), 0); assert.equal(await M.Fee.countDocuments({ student: { $in: [S2, S3] } }), 0);
  assert.equal(await M.User.exists({ _id: s2user }), null);
  const sheets = await M.Attendance.find({ class: C }); assert.ok(sheets.every((sh) => sh.records.every((x) => String(x.student) === S1))); ok('delete student: results, invoices, attendance rows and login all removed');

  r = await call('DELETE', `/classes/${C}`, { token: A }); expect(r, 409, 'class with students'); r = await call('DELETE', `/subjects/${math}`, { token: A }); expect(r, 409, 'subject in use'); ok('delete class/subject blocked while in use');
  const tmpC = (await call('POST', '/classes', { token: A, body: { name: 'Grade 7', section: 'A', academicYear: '2026-2027' } })).json.data._id;
  r = await call('DELETE', `/classes/${tmpC}`, { token: A }); expect(r, 200, 'delete empty class');
  const tmpS = (await call('POST', '/subjects', { token: A, body: { name: 'Art', code: 'ART' } })).json.data._id;
  r = await call('DELETE', `/subjects/${tmpS}`, { token: A }); expect(r, 200, 'delete free subject'); ok('delete unused class/subject succeeds');
  r = await call('DELETE', `/exams/${E}`, { token: A }); expect(r, 200, 'delete exam'); assert.equal(await M.ExamResult.countDocuments({ exam: E }), 0); ok('delete exam cascades to its results');

  console.log(`\nALL ${n} END-TO-END CHECKS PASSED (real MongoDB)`);
} catch (e) {
  console.error('\n✗ FAILED:', e.message);
  process.exitCode = 1;
}
server.close();
await mongoose.disconnect();
process.exit(process.exitCode || 0);

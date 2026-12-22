/**
 * Database seeder
 *
 *   npm run seed          demo school (empty database only)
 *   npm run seed:reset    wipe everything, then load the demo school
 *   npm run seed:destroy  wipe everything
 *   npm run seed:admin    create ONLY the first admin from ADMIN_EMAIL / ADMIN_PASSWORD (use this in production)
 *
 * Flags: --yes (skip the confirmation prompt), --allow-production (permit demo data when NODE_ENV=production)
 */
import 'dotenv/config';
import readline from 'node:readline/promises';
import mongoose from 'mongoose';
import {
  User, Teacher, Student, Subject, Class, Attendance, Exam, ExamResult, FeeStructure, Fee, Announcement,
} from '../models/index.js';
import { todayUTC, MONTH_NAMES } from '../utils/dates.js';
import { ROLES, EMAIL_REGEX } from '../utils/constants.js';

const args = new Set(process.argv.slice(2));
const MODELS = [Attendance, ExamResult, Exam, Fee, FeeStructure, Announcement, Student, Teacher, Class, Subject, User];

const fail = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

// ---------------------------------------------------------------------------- demo accounts
export const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@school.com', password: 'admin123' },
  { role: 'Teacher (class teacher of Grade 5 - A)', email: 'teacher@school.com', password: 'teacher123' },
  { role: 'Student / parent (Ali Khan, Grade 5 - A)', email: 'student@school.com', password: 'student123' },
];

// ---------------------------------------------------------------------------- helpers
// Fixed seed: the same demo school every time (dates are relative to today)
const mulberry32 = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rng = mulberry32(20261220);
const rand = (min, max) => min + rng() * (max - min);
const chance = (p) => rng() < p;
const pad = (n, width = 2) => String(n).padStart(width, '0');

const DAY = 24 * 60 * 60 * 1000;
const today = todayUTC();
const addDays = (date, n) => new Date(date.getTime() + n * DAY);
const isWeekday = (date) => date.getUTCDay() >= 1 && date.getUTCDay() <= 5;
const thisYear = today.getUTCFullYear();
const thisMonth = today.getUTCMonth() + 1;
const academicYear = thisMonth >= 4 ? `${thisYear}-${thisYear + 1}` : `${thisYear - 1}-${thisYear}`;

// ---------------------------------------------------------------------------- demo content
const SUBJECTS = [
  { name: 'English', code: 'ENG' }, { name: 'Urdu', code: 'URD' }, { name: 'Mathematics', code: 'MAT' },
  { name: 'Science', code: 'SCI' }, { name: 'Islamiyat', code: 'ISL' }, { name: 'Social Studies', code: 'SST' },
];

const TEACHERS = [
  { employeeId: 'T-001', firstName: 'Sara', lastName: 'Ahmed', gender: 'female', email: 'teacher@school.com', subjects: ['MAT'], qualification: 'M.Sc. Mathematics', experienceYears: 8 },
  { employeeId: 'T-002', firstName: 'Imran', lastName: 'Qureshi', gender: 'male', email: 'imran@school.com', subjects: ['ENG'], qualification: 'M.A. English', experienceYears: 11 },
  { employeeId: 'T-003', firstName: 'Hina', lastName: 'Siddiqui', gender: 'female', email: 'hina@school.com', subjects: ['SCI'], qualification: 'M.Sc. Physics', experienceYears: 6 },
  { employeeId: 'T-004', firstName: 'Bilal', lastName: 'Chaudhry', gender: 'male', email: 'bilal@school.com', subjects: ['URD', 'ISL', 'SST'], qualification: 'M.A. Urdu', experienceYears: 14 },
];
const SUBJECT_TEACHER = { MAT: 'T-001', ENG: 'T-002', SCI: 'T-003', URD: 'T-004', ISL: 'T-004', SST: 'T-004' };
// Subject order for the timetable rotation. Chosen so the shared teacher (T-004) never clashes between the two classes.
const ROTATION = ['URD', 'MAT', 'ISL', 'ENG', 'SST', 'SCI'];
const PERIODS = [['08:00', '08:40'], ['08:40', '09:20'], ['09:20', '10:00'], ['10:30', '11:10'], ['11:10', '11:50']];
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

const CLASSES = [
  {
    name: 'Grade 5', section: 'A', classTeacher: 'T-001', tuition: 5000, room: 'Room 5A', born: 2015,
    students: [
      ['Ali', 'Khan', 'male'], ['Ayesha', 'Siddiqui', 'female'], ['Hamza', 'Malik', 'male'], ['Fatima', 'Noor', 'female'],
      ['Omar', 'Raza', 'male'], ['Zainab', 'Hussain', 'female'], ['Zain', 'Abbas', 'male'], ['Maryam', 'Iqbal', 'female'],
      ['Usman', 'Tariq', 'male'], ['Hira', 'Javed', 'female'], ['Ahmed', 'Farooq', 'male'], ['Sana', 'Rehman', 'female'],
    ],
  },
  {
    name: 'Grade 6', section: 'B', classTeacher: 'T-003', tuition: 5500, room: 'Room 6B', born: 2014,
    students: [
      ['Bilal', 'Anwar', 'male'], ['Amna', 'Shahid', 'female'], ['Hassan', 'Mirza', 'male'], ['Laiba', 'Qadir', 'female'],
      ['Daniyal', 'Sheikh', 'male'], ['Noor', 'Fatima', 'female'], ['Saad', 'Butt', 'male'], ['Rabia', 'Akhtar', 'female'],
      ['Taha', 'Aslam', 'male'], ['Mahnoor', 'Gul', 'female'],
    ],
  },
];

// ---------------------------------------------------------------------------- safety
const describeTarget = () => ({ name: mongoose.connection.name, host: mongoose.connection.host });

const confirmDestructive = async (what, dbName) => {
  if (args.has('--yes')) return;
  if (!process.stdin.isTTY) fail(`${what} Re-run with --yes to confirm without a prompt.`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`${what}\nType the database name (${dbName}) to continue: `);
  rl.close();
  if (answer.trim() !== dbName) fail('Cancelled. Nothing was deleted.');
};

const isEmpty = async () => {
  const counts = await Promise.all(MODELS.map((m) => m.estimatedDocumentCount()));
  return counts.every((c) => c === 0);
};

const wipe = async () => {
  for (const model of MODELS) await model.deleteMany({});
};

// ---------------------------------------------------------------------------- modes
const createAdminOnly = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'School Administrator').trim();

  if (!EMAIL_REGEX.test(email)) fail('Set ADMIN_EMAIL to a valid email address.');
  if (password.length < 8) fail('Set ADMIN_PASSWORD to at least 8 characters.');
  if (['admin123', 'password', '12345678', 'password123', 'teacher123', 'student123'].includes(password.toLowerCase())) {
    fail('ADMIN_PASSWORD is too easy to guess. Choose something unique.');
  }

  if (await User.exists({ email })) {
    console.log(`An account for ${email} already exists. Nothing changed.`);
    return;
  }
  await User.createIndexes();
  await User.create({ name, email, password, role: ROLES.ADMIN });
  console.log(`Admin account created: ${email}\nSign in, then change the password from "My profile" if you shared it with anyone.`);
};

const seedDemoSchool = async () => {
  await Promise.all(MODELS.map((m) => m.createIndexes()));

  // ----- logins
  const admin = await User.create({ name: 'School Administrator', email: 'admin@school.com', password: 'admin123', role: ROLES.ADMIN, phone: '0300-1000000' });
  const teacherUsers = {};
  for (const t of TEACHERS) {
    teacherUsers[t.employeeId] = await User.create({
      name: `${t.firstName} ${t.lastName}`, email: t.email, password: 'teacher123', role: ROLES.TEACHER,
    });
  }

  // ----- subjects & teachers
  const subjects = {};
  for (const s of SUBJECTS) subjects[s.code] = await Subject.create(s);

  const teachers = {};
  for (const [i, t] of TEACHERS.entries()) {
    teachers[t.employeeId] = await Teacher.create({
      user: teacherUsers[t.employeeId]._id, employeeId: t.employeeId, firstName: t.firstName, lastName: t.lastName,
      gender: t.gender, email: t.email, phone: `0300-100000${i + 1}`, qualification: t.qualification,
      experienceYears: t.experienceYears, subjects: t.subjects.map((code) => subjects[code]._id),
      joiningDate: new Date(Date.UTC(2026 - t.experienceYears, 7, 1)), salary: 60000 + i * 7500,
      address: { city: 'Karachi', state: 'Sindh' },
    });
  }

  // ----- classes with subject teachers and a clash-free timetable
  const timetableFor = (offset, room) =>
    DAYS.map((day, d) => ({
      day,
      periods: PERIODS.map(([startTime, endTime], p) => {
        const code = ROTATION[(d + p + offset) % ROTATION.length];
        return { subject: subjects[code]._id, teacher: teachers[SUBJECT_TEACHER[code]]._id, startTime, endTime, room };
      }),
    }));

  const classes = [];
  for (const [i, def] of CLASSES.entries()) {
    classes.push(await Class.create({
      name: def.name, section: def.section, academicYear, capacity: 40,
      classTeacher: teachers[def.classTeacher]._id,
      subjects: SUBJECTS.map((s) => ({ subject: subjects[s.code]._id, teacher: teachers[SUBJECT_TEACHER[s.code]]._id })),
      timetable: timetableFor(i, def.room),
    }));
  }
  for (const cls of classes) {
    const ids = [cls.classTeacher, ...cls.subjects.map((s) => s.teacher)];
    await Teacher.updateMany({ _id: { $in: ids } }, { $addToSet: { classes: cls._id } });
  }

  // ----- students (the first one gets the demo login)
  const roster = []; // { doc, cls, def, ability, absentRate }
  let serial = 1;
  for (const [ci, def] of CLASSES.entries()) {
    for (const [si, [firstName, lastName, gender]] of def.students.entries()) {
      const isDemoStudent = ci === 0 && si === 0;
      const user = isDemoStudent
        ? await User.create({ name: `${firstName} ${lastName}`, email: 'student@school.com', password: 'student123', role: ROLES.STUDENT })
        : null;
      const doc = await Student.create({
        user: user ? user._id : undefined,
        admissionNumber: `ADM-${pad(26)}${pad(serial, 2)}`, rollNumber: String(si + 1),
        firstName, lastName, gender,
        dateOfBirth: new Date(Date.UTC(def.born + (si % 2), (si * 3) % 12, 1 + ((si * 7) % 27))),
        bloodGroup: ['A+', 'B+', 'O+', 'AB+', 'O-'][si % 5],
        class: classes[ci]._id, admissionDate: new Date(Date.UTC(thisYear - 1, 3, 5)),
        guardian: { name: `Mr ${lastName}`, relation: 'father', phone: `0301-55${pad(serial, 5)}`, occupation: ['Engineer', 'Shopkeeper', 'Doctor', 'Teacher', 'Banker'][si % 5] },
        address: { street: `House ${10 + serial}, Block ${(si % 5) + 1}`, city: 'Karachi', state: 'Sindh' },
      });
      // every 9th student struggles (so failing grades show up); the demo student has a few absences
      const struggling = serial % 9 === 0;
      roster.push({
        doc, ci,
        ability: struggling ? rand(24, 38) : rand(48, 94),
        absentRate: isDemoStudent ? 0.09 : chance(0.12) ? rand(0.28, 0.4) : rand(0.01, 0.1),
      });
      serial += 1;
    }
  }

  // ----- attendance: every weekday of the last 5 weeks (today only for Grade 5 - A, so the dashboard has something to flag)
  const sheets = [];
  for (let back = 35; back >= 0; back -= 1) {
    const date = addDays(today, -back);
    if (!isWeekday(date)) continue;
    for (const [ci, cls] of classes.entries()) {
      if (back === 0 && ci !== 0) continue;
      const records = roster
        .filter((r) => r.ci === ci)
        .map((r) => {
          const roll = rng();
          const status = roll < r.absentRate ? 'absent' : roll < r.absentRate + 0.04 ? 'late' : 'present';
          return { student: r.doc._id, status, remark: status === 'absent' && chance(0.4) ? 'Unwell' : undefined };
        });
      sheets.push({ class: cls._id, date, records, markedBy: teacherUsers[CLASSES[ci].classTeacher]._id });
    }
  }
  await Attendance.create(sheets);

  // ----- fee structures and 4 months of invoices
  for (const [ci, cls] of classes.entries()) {
    await FeeStructure.create({
      class: cls._id, academicYear,
      items: [
        { title: 'Tuition', amount: CLASSES[ci].tuition, frequency: 'monthly' },
        { title: 'Lab and computer', amount: 500, frequency: 'monthly' },
        { title: 'Annual fund', amount: 2000, frequency: 'annual' },
      ],
    });
  }

  const outcomes = { 3: [0.92, 0.06], 2: [0.88, 0.08], 1: [0.6, 0.2], 0: [0.4, 0.15] }; // [paid, partial]; the rest stay unpaid
  const methods = ['cash', 'cash', 'bank_transfer', 'online'];
  const invoices = [];
  for (let k = 3; k >= 0; k -= 1) {
    const first = new Date(Date.UTC(thisYear, thisMonth - 1 - k, 1));
    const feeYear = first.getUTCFullYear();
    const feeMonth = first.getUTCMonth() + 1;
    const dueDate = new Date(Date.UTC(feeYear, feeMonth - 1, 10));
    const [paidRate, partialRate] = dueDate > today ? [0.25, 0.05] : outcomes[k];

    roster.forEach((r, index) => {
      const net = CLASSES[r.ci].tuition + 500 - (index % 11 === 0 ? 500 : 0);
      const roll = rng();
      const payments = [];
      const paidOn = new Date(Math.min(addDays(dueDate, -Math.floor(rand(0, 6))).getTime(), today.getTime()));
      if (roll < paidRate) payments.push({ amount: net, method: methods[index % methods.length], paidOn, receivedBy: admin._id, reference: index % 4 === 2 ? `TX${100000 + index}` : undefined });
      else if (roll < paidRate + partialRate) payments.push({ amount: Math.round((net * rand(0.3, 0.7)) / 100) * 100, method: 'cash', paidOn, receivedBy: admin._id });

      // The demo student always has something to pay: last month half-paid, this month unpaid
      if (index === 0) {
        payments.length = 0;
        if (k >= 2) payments.push({ amount: net, method: 'cash', paidOn, receivedBy: admin._id });
        else if (k === 1) payments.push({ amount: Math.round((net * 0.5) / 100) * 100, method: 'cash', paidOn, receivedBy: admin._id });
      }

      invoices.push({
        student: r.doc._id, class: classes[r.ci]._id, title: `Fee - ${MONTH_NAMES[feeMonth - 1]} ${feeYear}`,
        feeMonth, feeYear, dueDate, createdBy: admin._id, payments,
        items: [{ title: 'Tuition', amount: CLASSES[r.ci].tuition }, { title: 'Lab and computer', amount: 500 }],
        discount: index % 11 === 0 ? 500 : 0,
      });
    });
  }
  await Fee.create(invoices);

  // ----- exams: a published mid-term for Grade 5 - A, an unpublished one for Grade 6 - B, and an upcoming unit test
  const examResults = [];
  for (const [ci, cls] of classes.entries()) {
    const start = addDays(today, -21);
    const exam = await Exam.create({
      name: `Mid-Term ${thisYear}`, examType: 'mid_term', academicYear, class: cls._id,
      startDate: start, endDate: addDays(start, 4), isPublished: ci === 0, createdBy: admin._id,
      subjects: SUBJECTS.map((s, i) => ({ subject: subjects[s.code]._id, totalMarks: 100, passingMarks: 33, examDate: addDays(start, i % 5) })),
    });
    for (const r of roster.filter((x) => x.ci === ci)) {
      examResults.push({
        exam: exam._id, student: r.doc._id, class: cls._id, enteredBy: teacherUsers[SUBJECT_TEACHER.MAT]._id,
        marks: SUBJECTS.map((s) => ({
          subject: subjects[s.code]._id, totalMarks: 100, passingMarks: 33,
          obtainedMarks: Math.max(8, Math.min(100, Math.round(r.ability + rand(-16, 12)))),
        })),
      });
    }
  }
  await ExamResult.create(examResults);
  await Exam.create({
    name: 'Unit Test 2', examType: 'unit_test', academicYear, class: classes[0]._id,
    startDate: addDays(today, 10), endDate: addDays(today, 11), createdBy: admin._id,
    subjects: ['MAT', 'ENG'].map((code, i) => ({ subject: subjects[code]._id, totalMarks: 25, passingMarks: 9, examDate: addDays(today, 10 + i) })),
  });

  // ----- announcements
  await Announcement.create([
    { title: 'Welcome to the new term', content: 'We wish all students and parents a productive term. Please check the timetable and your fee invoices in the portal.', isPinned: true, createdBy: admin._id },
    { title: 'Monthly fee reminder', content: 'Monthly fees are due by the 10th. Please clear any outstanding invoices to avoid a late fine.', audience: ['student'], priority: 'high', createdBy: admin._id },
    { title: 'Staff meeting on Friday', content: 'All teachers are requested to attend the staff meeting at 12:30 in the library. Bring your marks sheets.', audience: ['teacher'], createdBy: admin._id },
    { title: 'Parent-teacher meeting, Grade 5 - A', content: 'The parent-teacher meeting for Grade 5 - A is next week. Class teacher Sara Ahmed will share each child\'s progress.', audience: ['student'], class: classes[0]._id, expiresAt: addDays(today, 14), createdBy: admin._id },
  ]);
};

const printSummary = async () => {
  const [students, teachers, attendance, invoices, results] = await Promise.all([
    Student.countDocuments(), Teacher.countDocuments(), Attendance.countDocuments(), Fee.countDocuments(), ExamResult.countDocuments(),
  ]);
  console.log(`\nDemo school created (${academicYear}):`);
  console.log(`  ${students} students, ${teachers} teachers, 2 classes, 6 subjects`);
  console.log(`  ${attendance} attendance sheets, ${invoices} fee invoices, ${results} exam results\n`);
  console.log('Demo logins (all teachers use password "teacher123"):');
  DEMO_ACCOUNTS.forEach((a) => console.log(`  ${a.email.padEnd(20)} ${a.password.padEnd(12)} ${a.role}`));
  console.log('\nThese passwords are public. Never load this data into a database that real people use.\n');
};

// ---------------------------------------------------------------------------- main
const main = async () => {
  if (!process.env.MONGO_URI) fail('MONGO_URI is not set. Add it to backend/.env or pass it on the command line.');

  const mode = args.has('--destroy') ? 'destroy' : args.has('--admin-only') ? 'admin' : args.has('--reset') ? 'reset' : 'seed';
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction && (mode === 'seed' || mode === 'reset') && !args.has('--allow-production')) {
    fail('Refusing to create demo accounts with public passwords while NODE_ENV=production.\nUse "npm run seed:admin" to create your real first admin instead.');
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  const { name, host } = describeTarget();
  console.log(`Connected to database "${name}" on ${host}`);

  if (mode === 'admin') {
    await createAdminOnly();
  } else if (mode === 'destroy') {
    await confirmDestructive(`This permanently deletes ALL data in "${name}" on ${host}.`, name);
    await wipe();
    console.log('All data deleted.');
  } else {
    if (mode === 'reset') {
      await confirmDestructive(`This permanently deletes ALL data in "${name}" on ${host}, then loads demo data.`, name);
      await wipe();
    } else if (!(await isEmpty())) {
      fail(`"${name}" already contains data, so nothing was changed.\nUse "npm run seed:reset" to wipe it and load the demo school.`);
    }
    await seedDemoSchool();
    await printSummary();
  }

  await mongoose.disconnect();
};

main().catch(async (err) => {
  console.error('\nSeeding failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

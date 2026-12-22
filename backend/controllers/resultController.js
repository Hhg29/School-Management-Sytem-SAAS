import { Exam, ExamResult, Student, Class, Teacher } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertClassAccess, assertStudentAccess } from '../utils/access.js';
import { gradeRemark } from '../utils/grade.js';
import { ROLES } from '../utils/constants.js';

const studentFields = 'firstName lastName rollNumber admissionNumber';

// Subjects this user may enter marks for. null = every subject (admin / class teacher).
const getEditableSubjectIds = async (user, cls) => {
  if (user.role === ROLES.ADMIN) return null;

  const teacher = await Teacher.findOne({ user: user._id }).select('_id');
  if (!teacher) throw new ApiError(403, 'No teacher record is linked to this account');
  if (cls.classTeacher && String(cls.classTeacher) === String(teacher._id)) return null;

  return new Set(
    cls.subjects
      .filter((s) => s.teacher && String(s.teacher) === String(teacher._id))
      .map((s) => String(s.subject))
  );
};

// Competition ranking: equal percentages share a rank
const rankOf = (percentage, allPercentages) => 1 + allPercentages.filter((p) => p > percentage).length;

// @route PUT /api/results/exam/:examId   (admin, teacher of the class)
// Body: { entries: [{ student, marks: [{ subject, obtainedMarks }], remarks }] }
// Creates or updates results. Marks of other subjects already on file are kept, so each subject
// teacher can submit only their own subject. Totals, percentage, grade and pass/fail are server-calculated.
export const saveResults = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.examId);
  if (!exam) throw new ApiError(404, 'Exam not found');
  await assertClassAccess(req.user, exam.class);

  const cls = await Class.findById(exam.class);
  const editable = await getEditableSubjectIds(req.user, cls);
  const examSubjects = new Map(exam.subjects.map((s) => [String(s.subject), s]));

  const { entries } = req.body;
  const classStudents = await Student.find({
    class: exam.class,
    _id: { $in: entries.map((e) => e.student) },
  }).select('_id');
  const validStudents = new Set(classStudents.map((s) => String(s._id)));

  // Validate every entry first so a bad row does not leave half the sheet saved
  for (const entry of entries) {
    if (!validStudents.has(String(entry.student))) {
      throw new ApiError(400, 'One or more students do not belong to this exam\'s class');
    }
    for (const mark of entry.marks) {
      const config = examSubjects.get(String(mark.subject));
      if (!config) throw new ApiError(400, 'One or more subjects are not part of this exam');
      if (editable && !editable.has(String(mark.subject))) {
        throw new ApiError(403, 'You can only enter marks for the subjects you teach in this class');
      }
      if (mark.obtainedMarks > config.totalMarks) {
        throw new ApiError(400, `Obtained marks cannot exceed the total marks (${config.totalMarks})`);
      }
    }
  }

  for (const entry of entries) {
    let doc = await ExamResult.findOne({ exam: exam._id, student: entry.student });
    if (!doc) doc = new ExamResult({ exam: exam._id, student: entry.student, class: exam.class });

    for (const mark of entry.marks) {
      const config = examSubjects.get(String(mark.subject));
      const existing = doc.marks.find((m) => String(m.subject) === String(mark.subject));
      if (existing) {
        existing.obtainedMarks = mark.obtainedMarks;
        existing.totalMarks = config.totalMarks;
        existing.passingMarks = config.passingMarks;
      } else {
        doc.marks.push({
          subject: mark.subject,
          obtainedMarks: mark.obtainedMarks,
          totalMarks: config.totalMarks,
          passingMarks: config.passingMarks,
        });
      }
    }
    if (entry.remarks !== undefined) doc.remarks = entry.remarks;
    doc.enteredBy = req.user._id;
    await doc.save();
  }

  res.json({ success: true, message: `Marks saved for ${entries.length} student(s)`, saved: entries.length });
});

// @route GET /api/results/exam/:examId/sheet   (admin, teacher of the class)
// Marks-entry sheet: every active student with the marks already saved per subject.
export const getResultSheet = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.examId)
    .populate('subjects.subject', 'name code')
    .populate('class', 'name section academicYear classTeacher subjects');
  if (!exam) throw new ApiError(404, 'Exam not found');
  await assertClassAccess(req.user, exam.class._id);

  const editable = await getEditableSubjectIds(req.user, exam.class);
  const [students, results] = await Promise.all([
    Student.find({ class: exam.class._id, status: 'active' }).select(studentFields).sort({ rollNumber: 1, firstName: 1 }),
    ExamResult.find({ exam: exam._id }),
  ]);
  const byStudent = new Map(results.map((r) => [String(r.student), r]));

  const rows = students.map((student) => {
    const result = byStudent.get(String(student._id));
    const marks = {};
    if (result) result.marks.forEach((m) => { marks[String(m.subject)] = m.obtainedMarks; });
    return {
      student,
      marks,
      remarks: result ? result.remarks || '' : '',
      percentage: result ? result.percentage : null,
      grade: result ? result.grade : null,
      result: result ? result.result : null,
    };
  });

  const examSubjectIds = exam.subjects.map((s) => String(s.subject._id));
  res.json({
    success: true,
    data: {
      exam: {
        _id: exam._id,
        name: exam.name,
        academicYear: exam.academicYear,
        isPublished: exam.isPublished,
        class: { _id: exam.class._id, name: exam.class.name, section: exam.class.section },
        subjects: exam.subjects,
      },
      editableSubjects: editable ? examSubjectIds.filter((id) => editable.has(id)) : examSubjectIds,
      students: rows,
    },
  });
});

// @route GET /api/results/exam/:examId   (admin, teacher of the class) - results with class ranking
export const getExamResults = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.examId).populate('subjects.subject', 'name code');
  if (!exam) throw new ApiError(404, 'Exam not found');
  await assertClassAccess(req.user, exam.class);

  const results = await ExamResult.find({ exam: exam._id })
    .populate('student', studentFields)
    .populate('marks.subject', 'name code')
    .sort({ percentage: -1 });

  const percentages = results.map((r) => r.percentage);
  const data = results.map((r) => ({ ...r.toObject(), rank: rankOf(r.percentage, percentages) }));

  const passed = results.filter((r) => r.result === 'pass').length;
  res.json({
    success: true,
    exam: { _id: exam._id, name: exam.name, academicYear: exam.academicYear, isPublished: exam.isPublished, subjects: exam.subjects },
    stats: {
      students: results.length,
      passed,
      failed: results.length - passed,
      passRate: results.length ? Number(((passed / results.length) * 100).toFixed(2)) : 0,
      average: results.length ? Number((percentages.reduce((a, b) => a + b, 0) / results.length).toFixed(2)) : 0,
      highest: results.length ? Math.max(...percentages) : 0,
    },
    data,
  });
});

// @route GET /api/results/student/:studentId   (admin, teacher of the class, the student - published only)
export const getStudentResults = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.studentId).select('firstName lastName admissionNumber class user');
  if (!student) throw new ApiError(404, 'Student not found');
  await assertStudentAccess(req.user, student);

  let results = await ExamResult.find({ student: student._id })
    .populate('exam', 'name examType academicYear isPublished startDate')
    .sort({ createdAt: -1 });
  results = results.filter((r) => r.exam);
  if (req.user.role === ROLES.STUDENT) results = results.filter((r) => r.exam.isPublished);

  res.json({
    success: true,
    count: results.length,
    student: { _id: student._id, fullName: student.fullName, admissionNumber: student.admissionNumber },
    data: results,
  });
});

// @route GET /api/results/report-card/:examId/:studentId   (admin, teacher of the class, the student - published only)
// Everything the printable report card needs in one response.
export const getReportCard = asyncHandler(async (req, res) => {
  const [exam, student] = await Promise.all([
    Exam.findById(req.params.examId).populate('subjects.subject', 'name code').populate('class', 'name section academicYear'),
    Student.findById(req.params.studentId).populate('class', 'name section academicYear'),
  ]);
  if (!exam) throw new ApiError(404, 'Exam not found');
  if (!student) throw new ApiError(404, 'Student not found');

  await assertStudentAccess(req.user, student);
  if (req.user.role === ROLES.STUDENT && !exam.isPublished) {
    throw new ApiError(403, 'Results for this exam have not been published yet');
  }

  const [result, classResults] = await Promise.all([
    ExamResult.findOne({ exam: exam._id, student: student._id }),
    ExamResult.find({ exam: exam._id }).select('percentage'),
  ]);
  if (!result) throw new ApiError(404, 'No result has been recorded for this student in this exam');

  const markBySubject = new Map(result.marks.map((m) => [String(m.subject), m]));
  const subjects = exam.subjects.map((config) => {
    const mark = markBySubject.get(String(config.subject._id));
    return {
      subject: config.subject,
      totalMarks: config.totalMarks,
      passingMarks: config.passingMarks,
      obtainedMarks: mark ? mark.obtainedMarks : null,
      grade: mark ? mark.grade : null,
      status: mark ? (mark.obtainedMarks >= config.passingMarks ? 'pass' : 'fail') : 'pending',
    };
  });

  const percentages = classResults.map((r) => r.percentage);
  res.json({
    success: true,
    data: {
      student: {
        _id: student._id,
        fullName: student.fullName,
        admissionNumber: student.admissionNumber,
        rollNumber: student.rollNumber,
        gender: student.gender,
        dateOfBirth: student.dateOfBirth,
        guardian: student.guardian && { name: student.guardian.name, relation: student.guardian.relation },
      },
      class: student.class,
      exam: {
        _id: exam._id,
        name: exam.name,
        examType: exam.examType,
        academicYear: exam.academicYear,
        startDate: exam.startDate,
        endDate: exam.endDate,
      },
      subjects,
      summary: {
        totalObtained: result.totalObtained,
        totalMax: result.totalMax,
        percentage: result.percentage,
        grade: result.grade,
        remark: gradeRemark(result.grade),
        result: result.result,
        rank: rankOf(result.percentage, percentages),
        classSize: classResults.length,
        complete: subjects.every((s) => s.obtainedMarks !== null),
      },
      remarks: result.remarks || '',
      generatedAt: new Date(),
    },
  });
});

// @route DELETE /api/results/:id   (admin, teacher of the class)
export const deleteResult = asyncHandler(async (req, res) => {
  const result = await ExamResult.findById(req.params.id);
  if (!result) throw new ApiError(404, 'Result not found');
  await assertClassAccess(req.user, result.class);

  await result.deleteOne();
  res.json({ success: true, message: 'Result deleted' });
});

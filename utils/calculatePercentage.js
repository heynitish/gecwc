const Attendance = require('../models/Attendance');
const Lecture = require('../models/Lecture');

module.exports = async function calculatePercentage(studentId) {
    // returns object keyed by subjectCode: { held, attend, percentage }
    const attendances = await Attendance.find({ student: studentId }).populate('lecture', 'subjectCode subjectName');

    const map = {};
    attendances.forEach(a => {
        const lecture = a.lecture;
        if (!lecture) return;
        const key = lecture.subjectCode || lecture.subjectName;
        if (!map[key]) map[key] = { subjectName: lecture.subjectName, held: 0, attend: 0 };
        // count WO/H as not reducing held? Traditional approach: held counts all scheduled lectures.
        map[key].held += 1;
        if (a.status === 'P') map[key].attend += 1;
    });

    const result = {};
    Object.entries(map).forEach(([k, v]) => {
        const perc = v.held === 0 ? 0 : (v.attend / v.held) * 100;
        result[k] = { subjectName: v.subjectName, held: v.held, attend: v.attend, percentage: Number(perc.toFixed(2)) };
    });

    return result;
};

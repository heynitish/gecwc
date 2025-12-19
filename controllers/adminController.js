const Lecture = require("../models/Lecture");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const User = require("../models/User");

// /**
//  * @desc    Get all lectures for admin
//  * @route   GET /api/admin/lectures
//  * @access  Private (Admin)
//  */
exports.getLectures = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const query = {};

        if (startDate && endDate) {
            query.date = {
                $gte: new Date(startDate), // Greater than or equal to start date
                $lte: new Date(endDate),   // Less than or equal to end date
            };
        }
        // Explicitly select all necessary fields to ensure department is included
        const lectures = await Lecture.find(query).select('title subject date time classroom teacherName department').sort({ date: 1 }); // Sort by date ascending
        res.status(200).json(lectures);
    } catch (err) {
        console.error("❌ Error in getLectures (admin):", err);
        res.status(500).json({ message: "Server error while fetching lectures." });
    }
};

/**
 * @desc    Create a new lecture
 * @route   POST /api/admin/create-lecture
 * @access  Private (Admin)
 */
exports.createLecture = async (req, res) => {
    try {
        const { title, subject, date, time, classroom, teacherName, department } = req.body;

        // Basic validation
        if (!title || !subject || !date || !time || !department) {
            return res.status(400).json({ message: "All fields are required." });
        }

        const newLecture = await Lecture.create({ title, subject, date, time, classroom, teacherName, department });
        res.status(201).json(newLecture);
    } catch (err) {
        console.error("❌ Error in createLecture (admin):", err);
        res.status(500).json({ message: "Server error while creating lecture." });
    }
};

/**
 * @desc    Create multiple lectures in a batch
 * @route   POST /api/admin/create-batch-lectures
 * @access  Private (Admin)
 */
exports.createBatchLectures = async (req, res) => {
    try {
        const { lectures } = req.body; // Expect an array of lecture objects

        // Basic validation
        if (!lectures || !Array.isArray(lectures) || lectures.length === 0) {
            return res.status(400).json({ message: "Lectures array is required." });
        }

        // Validate each lecture object in the array (optional but good practice)

        const createdLectures = await Lecture.insertMany(lectures);
        res.status(201).json(createdLectures);

    } catch (err) {
        console.error("❌ Error in createBatchLectures (admin):", err);
        res.status(500).json({ message: "Server error while creating batch lectures." });
    }
};

/**
 * @desc    Mark attendance for students in a lecture
 * @route   POST /api/admin/mark-attendance
 * @access  Private (Admin)
 */
exports.markAttendance = async (req, res) => {
    try {
        const { presentIds, lectureId } = req.body;

        // Basic validation
        if (!lectureId || !presentIds || !Array.isArray(presentIds)) {
            return res.status(400).json({ message: "Lecture ID and presentIds array are required." });
        }

        // Find the lecture to get its department
        const lecture = await Lecture.findById(lectureId);
        if (!lecture) {
            return res.status(404).json({ message: "Lecture not found." });
        }

        // Find all users who are students in that specific department
        const usersInDepartment = await User.find({ role: 'student', department: lecture.department });
        if (!usersInDepartment || usersInDepartment.length === 0) {
            return res.status(404).json({ message: `No students found in the ${lecture.department} department.` });
        }

        // Get the IDs of these users
        const studentIdsInDepartment = usersInDepartment.map(user => user._id.toString());

        // Prepare attendance updates
        const attendanceUpdates = studentIdsInDepartment.map(userId => {
            const status = presentIds.includes(userId) ? 'present' : 'absent';
            return {
                updateOne: {
                    filter: { lecture: lectureId, student: userId },
                    update: { status },
                    upsert: true,
                    setDefaultsOnInsert: true
                }
            };
        });

        // Bulk update attendance
        await Attendance.bulkWrite(attendanceUpdates);

        res.status(200).json({ message: "Attendance marked successfully." });
    } catch (err) {
        console.error("❌ Error in markAttendance (admin):", err);
        res.status(500).json({ message: "Server error while marking attendance." });
    }
};

/**
 * @desc    Edit an existing lecture
 * @route   PUT /api/admin/edit-lecture/:id
 * @access  Private (Admin)
 */
exports.editLecture = async (req, res) => {
    try {
        const lectureId = req.params.id;
        const { title, subject, date, time, classroom, teacherName } = req.body;

        // Basic validation
        if (!title || !subject || !date || !time || !classroom || !teacherName) {
            return res.status(400).json({ message: "All fields are required." });
        }

        const updatedLecture = await Lecture.findByIdAndUpdate(
            lectureId,
            { title, subject, date, time, classroom, teacherName },
            { new: true, runValidators: true }
        );

        if (!updatedLecture) {
            return res.status(404).json({ message: "Lecture not found." });
        }

        res.status(200).json(updatedLecture);
    } catch (err) {
        console.error("❌ Error in editLecture (admin):", err);
        res.status(500).json({ message: "Server error while updating lecture." });
    }
};

/**
 * @desc    Get attendance records for a specific lecture
 * @route   GET /api/admin/attendance/:lectureId
 * @access  Private (Admin)
 */
exports.getAttendanceForLecture = async (req, res) => {
    try {
        const { lectureId } = req.params;

        const attendanceRecords = await Attendance.find({ lecture: lectureId })
            .populate({
                path: 'student',
                select: 'name regNo' // Select specific fields from the User model
            })
            .sort({ 'student.name': 1 }); // Sort by student name

        if (!attendanceRecords) {
            return res.status(404).json({ message: "No attendance records found for this lecture." });
        }

        res.status(200).json(attendanceRecords);
    } catch (err) {
        console.error("❌ Error in getAttendanceForLecture (admin):", err);
        res.status(500).json({ message: "Server error while fetching attendance records." });
    }
};
/**
 * @desc    Delete a lecture and its attendance records
 * @route   DELETE /api/admin/delete-lecture/:id
 * @access  Private (Admin)
 */
exports.deleteLecture = async (req, res) => {
    try {
        const lectureId = req.params.id;

        // Find the lecture to ensure it exists
        const lecture = await Lecture.findById(lectureId);
        if (!lecture) {
            return res.status(404).json({ message: "Lecture not found." });
        }

        // Delete all attendance records associated with this lecture
        await Attendance.deleteMany({ lecture: lectureId });

        // Delete the lecture itself
        await Lecture.findByIdAndDelete(lectureId);

        res.status(200).json({ message: "Lecture and associated attendance records deleted successfully." });
    } catch (err) {
        console.error("❌ Error in deleteLecture (admin):", err);
        res.status(500).json({ message: "Server error while deleting lecture." });
    }
};
/**
 * @desc    Approve a student registration
 * @route   PUT /api/admin/approve-student/:id
 * @access  Private (Admin)
 */
exports.approveStudent = async (req, res) => {
    try {
        const studentId = req.params.id;

        // Find the student document
        const student = await Student.findById(studentId);
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        // Update the user's approved status
        const updatedUser = await User.findByIdAndUpdate(
            student.userId,
            { approved: true },
            { new: true }
        );

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json({ message: "Student approved successfully", student: updatedUser });
    } catch (err) {
        console.error("❌ Error in approveStudent (admin):", err);
        res.status(500).json({ message: "Server error while approving student." });
    }
};

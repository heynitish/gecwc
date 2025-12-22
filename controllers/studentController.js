const Lecture = require("../models/Lecture");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const User = require("../models/User"); // Import the User model
const PushToken = require("../models/PushToken"); // Import PushToken model

// ✅ Get all lectures for student
exports.getStudentLectures = async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({ message: "Access denied" });
        }

        const lectures = await Lecture.find().sort({ date: -1 });
        res.status(200).json(lectures);
    } catch (err) {
        console.error("❌ Error in getStudentLectures (student):", err);
        res.status(500).json({ message: "Server error while fetching lectures." });
    }
};

// ✅ Get subject-wise attendance percentage
exports.getAttendance = async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({ message: "Access denied" });
        }

        // Get all unique subjects from lectures
        const allLectures = await Lecture.find().select("subject");
        const uniqueSubjects = [...new Set(allLectures.map(lec => lec.subject))];

        // Get attendance records for the student
        const records = await Attendance.find({ student: req.user.id }).populate("lecture");

        const subjectMap = {};
        // Initialize all subjects with 0 attendance
        uniqueSubjects.forEach(subject => {
            subjectMap[subject] = { total: 0, present: 0 };
        });

        // Populate with actual attendance data
        for (const rec of records) {
            const subject = rec.lecture?.subject || "Unknown";
            if (subjectMap[subject]) {
                subjectMap[subject].total += 1;
                if (rec.status === "present") subjectMap[subject].present += 1;
            }
        }

        const attendance = Object.entries(subjectMap).map(([subject, stats]) => ({
            subject,
            percent: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0
        }));

        res.status(200).json(attendance);
    } catch (err) {
        console.error("❌ Error in getAttendance (student):", err);
        res.status(500).json({ message: "Server error while fetching attendance." });
    }
};

// ✅ Get all students (admin only)
exports.getAllStudents = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({ message: "Access denied" });
        }

        const { department } = req.query;

        // Find users based on role and optionally department
        const userQuery = { role: 'student' };
        if (department) {
            userQuery.department = department;
        }

        const users = await User.find(userQuery).select('_id');
        const userIds = users.map(user => user._id);

        // Find the corresponding Student documents and populate the userId field
        const students = await Student.find({ userId: { $in: userIds } })
            .populate("userId", "name email regNo approved department") // Also populate department
            .sort({ createdAt: -1 });

        res.status(200).json(students);
    } catch (err) {
        console.error("❌ Error in getAllStudents (admin):", err);
        res.status(500).json({ message: "Server error while fetching students." });
    }
};

// ✅ Get student profile
exports.getStudentProfile = async (req, res) => {
    try {
        // Find the user directly to avoid dependency on Student document
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ userId: user });
    } catch (err) {
        console.error("❌ Error in getStudentProfile:", err);
        res.status(500).json({ message: "Server error while fetching profile." });
    }
};

// ✅ Update student profile
exports.updateStudentProfile = async (req, res) => {
    try {
        const { name, regNo, department } = req.body;
        const userId = req.user.id;

        // Basic validation
        if (!name && !regNo && !department) {
            return res.status(400).json({ message: "At least one field (Name, Registration Number, or Department) is required." });
        }

        const updatedFields = {};
        if (department) updatedFields.department = department;
        if (name) updatedFields.name = name;
        if (regNo) updatedFields.regNo = regNo;

        // Update the primary User model
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: updatedFields },
            { new: true, runValidators: true }
        );

        if (!updatedUser) return res.status(404).json({ message: "User not found." });

        // The user is updated, now return the updated user data in the same structure as getStudentProfile
        const studentProfile = { userId: updatedUser };

        res.status(200).json(studentProfile);
    } catch (err) {
        console.error("❌ Error in updateStudentProfile:", err);
        res.status(500).json({ message: "Server error while updating profile." });
    }
};

// ✅ Delete a student (admin only)
exports.deleteStudent = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({ message: "Access denied" });
        }

        const studentId = req.params.id;
        const student = await Student.findById(studentId);

        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        // Delete the associated User document
        await User.findByIdAndDelete(student.userId);
        // Delete the Student document
        await Student.findByIdAndDelete(studentId);

        res.status(200).json({ message: "Student deleted successfully" });
    } catch (err) {
        console.error("❌ Error in deleteStudent (admin):", err);
        res.status(500).json({ message: "Server error while deleting student." });
    }
};

/**
 * @desc    Get all lectures for which a student was marked absent
 * @route   GET /api/student/absent-lectures
 * @access  Private (Student)
 */
exports.getAbsentLectures = async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({ message: "Access denied" });
        }

        // Find attendance records where the student was absent
        const absentRecords = await Attendance.find({ student: req.user.id, status: 'absent' })
            .populate({
                path: 'lecture',
                select: 'title subject date time teacherName classroom', // Specify fields to return
            })
            .sort({ 'lecture.date': -1 });

        res.status(200).json(absentRecords);
    } catch (err) {
        console.error("❌ Error in getAbsentLectures (student):", err);
        res.status(500).json({ message: "Server error while fetching absent lectures." });
    }
};

// ✅ Save Push Notification Token
exports.savePushToken = async (req, res) => {
    try {
        const { pushToken } = req.body;

        if (!pushToken) {
            return res.status(400).json({ message: "Push token is required" });
        }
        
        // Ensure user is authenticated to avoid crashes
        if (!req.user || !req.user.id) {
            return res.status(200).json({ message: "User not authenticated, skipping push token." });
        }

        // Fix: Delete any existing entry with this token to prevent duplicate key errors
        // This happens when multiple users login on the same device (same push token)
        await PushToken.deleteOne({ token: pushToken });

        // Save or update the push token for the logged-in user
        await PushToken.findOneAndUpdate(
            { user: req.user.id },
            { token: pushToken },
            { upsert: true, new: true }
        );

        res.status(200).json({ message: "Push token saved successfully" });
    } catch (err) {
        console.error("❌ Error in savePushToken:", err);
        // Return 200 to prevent frontend error alerts for this background task
        res.status(200).json({ message: "Server error while saving push token (handled)." });
    }
};

const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/authMiddleware");
const adminController = require("../controllers/adminController");
const studentController = require("../controllers/studentController");
const User = require('../models/User');
const Lecture = require('../models/Lecture'); // Lecture model ko import karein
const Attendance = require('../models/Attendance'); // Attendance model ko import karein
const Announcement = require('../models/Announcement'); // Announcement model ko import karein
const PushToken = require('../models/PushToken'); // PushToken model ko import karein
const sendPushNotification = require('../utils/sendNotification'); // Notification helper ko import karein

// ✅ Get all lectures
router.get("/lectures", protect, admin, adminController.getLectures);

// ✅ Create a new lecture
router.post("/create-lecture", protect, admin, adminController.createLecture);

// ✅ Edit an existing lecture
router.put("/edit-lecture/:id", protect, admin, adminController.editLecture);

// ✅ Mark attendance for a student
router.post("/mark-attendance", protect, admin, adminController.markAttendance);

// ✅ Create batch lectures
router.post("/create-batch-lectures", protect, admin, adminController.createBatchLectures);

// ✅ Get all students (admin only)
router.get("/students", protect, admin, studentController.getAllStudents);

// ✅ Delete a student (admin only)
router.delete("/students/:id", protect, admin, studentController.deleteStudent);

// @desc    Delete a lecture
// @route   DELETE /api/admin/delete-lecture/:id
router.delete("/delete-lecture/:id", protect, admin, adminController.deleteLecture);

// ✅ Approve a student registration
router.put("/approve-student/:id", protect, admin, adminController.approveStudent);

// ✅ Get attendance for a specific lecture
router.get("/attendance/:lectureId", protect, admin, adminController.getAttendanceForLecture);

// ✅ Create a new admin (by an existing admin)
router.post("/create-admin", protect, admin, async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please provide name, email, and password' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
        return res.status(400).json({ message: 'User with this email already exists' });
    }

    const adminUser = new User({ name, email, password, role: 'admin' });
    await adminUser.save();

    res.status(201).json({ message: 'Admin created successfully', user: { id: adminUser._id, name: adminUser.name, email: adminUser.email } });
});

// ✅ Get Defaulter List
router.get("/defaulters", protect, admin, async (req, res) => {
    try {
        const threshold = parseFloat(req.query.threshold) || 75.0; // Default 75%

        const students = await User.find({ role: 'student', approved: true });
        const totalLectures = await Lecture.countDocuments();

        if (totalLectures === 0) {
            return res.json([]); // Agar koi lecture hi nahi hai to khaali list bhejein
        }

        const defaulters = [];

        for (const student of students) {
            const attendedCount = await Attendance.countDocuments({
                studentId: student._id,
                status: 'present'
            });

            const attendancePercentage = (attendedCount / totalLectures) * 100;

            if (attendancePercentage < threshold) {
                defaulters.push({
                    _id: student._id,
                    name: student.name,
                    regNo: student.regNo,
                    attendancePercentage: parseFloat(attendancePercentage.toFixed(2)),
                });
            }
        }
        res.json(defaulters);
    } catch (error) {
        console.error("Error fetching defaulters:", error);
        res.status(500).json({ message: "Server error while fetching defaulter list." });
    }
});

// --- Announcement Routes ---

// @desc    Create a new announcement
// @route   POST /api/admin/announcements
// @access  Private/Admin
router.post('/announcements', protect, admin, async (req, res) => {
    const { title, content } = req.body;
    if (!title || !content) {
        return res.status(400).json({ message: 'Title and content are required.' });
    }
    try {
        const announcement = new Announcement({ title, content, authorName: req.user.name });
        await announcement.save();
        res.status(201).json(announcement);
    } catch (error) {
        res.status(500).json({ message: 'Server error while creating announcement.' });
    }
});

// @desc    Get all announcements
// @route   GET /api/admin/announcements
// @access  Private (for all logged-in users)
router.get('/announcements', protect, async (req, res) => {
    const announcements = await Announcement.find().sort({ createdAt: -1 });
    res.json(announcements);
});

// @desc    Delete an announcement
// @route   DELETE /api/admin/announcements/:id
// @access  Private/Admin
router.delete('/announcements/:id', protect, admin, async (req, res) => {
    try {
        const announcement = await Announcement.findById(req.params.id);

        if (!announcement) {
            return res.status(404).json({ message: 'Announcement not found' });
        }

        await announcement.deleteOne();
        res.json({ message: 'Announcement removed successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error while deleting announcement' });
    }
});

module.exports = router;

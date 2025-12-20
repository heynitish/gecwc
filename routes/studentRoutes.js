const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware"); // Using protect for clarity
const studentController = require("../controllers/studentController");

router.get("/lectures", protect, studentController.getStudentLectures);
router.get("/attendance", protect, studentController.getAttendance);

// ✅ Get lectures where student was absent
router.get("/absent-lectures", protect, studentController.getAbsentLectures);

router.route("/profile")
    .get(protect, studentController.getStudentProfile)
    .put(protect, studentController.updateStudentProfile); // Add this PUT handler

// ✅ Save Push Token Route
router.post("/save-push-token", protect, studentController.savePushToken);

module.exports = router;

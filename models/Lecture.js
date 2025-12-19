const mongoose = require("mongoose");

const lectureSchema = new mongoose.Schema({
    title: { type: String, required: true },
    subject: { type: String, required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },       // e.g., "10:00 AM – 11:00 AM"
    classroom: { type: String, required: true },  // e.g., "Room 204" or "Block A"
    teacherName: { type: String, required: true },// e.g., "Dr. Sharma"
    department: { type: String, required: true }, // Add this line
}, { timestamps: true });

module.exports = mongoose.model("Lecture", lectureSchema);

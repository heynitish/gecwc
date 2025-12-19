const mongoose = require("mongoose");

const facultySchema = new mongoose.Schema({
    name: String,
    email: String,
    department: String,
    code: { type: String, unique: true }, // ✅ Add this
});

module.exports = mongoose.model("Faculty", facultySchema);

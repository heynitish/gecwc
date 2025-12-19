const mongoose = require("mongoose");
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["student", "admin"], default: "student" },
    regNo: { type: String }, // ✅ Only for students
    approved: { type: Boolean, default: function() { return this.role === "admin"; } }, // ✅ Admins auto-approved, students need approval
    department: { type: String }, // ✅ Department field for students

    // --- Fields for Password Reset ---
    passwordResetToken: String,
    passwordResetExpires: Date,
}, { timestamps: true });

// Mongoose middleware to hash password before saving
userSchema.pre('save', async function(next) {
    // Only run this function if password was actually modified
    if (!this.isModified('password')) return next();

    // Hash the password with a cost of 12
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

module.exports = mongoose.model("User", userSchema);

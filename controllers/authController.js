const User = require("../models/User");
const Student = require("../models/Student");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const generateToken = (id) => {
    return jwt.sign({ id: id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// ✅ Student registration
exports.registerStudent = async (req, res) => {
    try {
        const { name, email, password, regNo, department } = req.body;

        const existing = await User.findOne({ email });
        if (existing) return res.status(400).json({ message: "This email is already registered. Please login." });

        const hashed = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            name,
            email,
            password: hashed,
            role: "student",
            regNo: regNo || '', // Make regNo optional, default to empty string if not provided
            department: department, // Save the department
            approved: false, // Students need admin approval
        });

        // Create the corresponding Student document with all required fields
        await Student.create({
            userId: newUser._id
        });

        // Then send it in the response
        res.status(201).json({ message: "User registered successfully. Please login." });
    } catch (err) {
        // Log the full error for better debugging
        console.error("❌ Register error:", err);
        res.status(500).json({ message: "Server error during registration." });
    }
};

// ✅ Login
exports.login = async (req, res) => {
    try {
        const { email, password, role } = req.body; // Take role from frontend
        // Find user by email only, making it more robust
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        // Add an extra check to ensure the user is logging in with the correct role
        if (user.role !== role) {
            return res.status(403).json({ message: `You are not registered as a '${role}'.` });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: "Invalid email or password." });

        // Check if student is approved (admins are auto-approved)
        if (user.role === "student" && !user.approved) {
            return res.status(403).json({ message: "Your account is pending admin approval. Please contact your teacher." });
        }

        res.json({
            token: generateToken(user._id),
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                regNo: user.regNo || "",
                department: user.department || "", // Return the department
            },
        });
    } catch (err) {
        console.error("❌ Login error:", err);
        res.status(500).json({ message: "Server error during login." });
    }
};

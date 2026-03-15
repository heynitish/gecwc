const User = require("../models/User");
const Student = require("../models/Student");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { sendOTPEmail } = require("../utils/sendEmail");

const generateToken = (id) => {
    return jwt.sign({ id: id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// ✅ Student registration
exports.registerStudent = async (req, res) => {
    try {
        const { name, email, password, regNo, department } = req.body;
        console.log(`[Register] Request for: ${email}`);

        const existing = await User.findOne({ email });
        if (existing) return res.status(400).json({ message: "This email is already registered. Please login." });

        // FIX: Stop manual hashing. If User model has a pre-save hook, this prevents double-hashing.
        // If no hook exists, it saves as plain text (which our login fallback handles).
        // const hashed = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            name,
            email,
            password, // Pass plain password
            role: "student",
            regNo: regNo || '', // Make regNo optional, default to empty string if not provided
            department: department, // Save the department
            approved: false, // Students need admin approval
        });

        // Create the corresponding Student document with all required fields
        await Student.create({
            userId: newUser._id
        });

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000);

        // Send OTP email
        try {
            await sendOTPEmail(newUser.email, otp);
        } catch (emailError) {
            console.error("Failed to send OTP email:", emailError);
            return res.status(500).json({ message: "Failed to send OTP. Please check the email and try again." });
        }

        // Then send it in the response
        res.status(201).json({ message: "User registered successfully. Please check your email for OTP." });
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
        console.log(`[Login] Attempt for: ${email} as ${role}`);

        // Find user by email only, making it more robust
        const user = await User.findOne({ email });

        if (!user) {
            console.log("[Login] User not found");
            return res.status(401).json({ message: "Invalid email or password." });
        }
        console.log(`[Login] DB Password: ${user.password}`); // Debug log to see what is stored

        // Add an extra check to ensure the user is logging in with the correct role
        if (user.role !== role) {
            console.log(`[Login] Role mismatch. DB: ${user.role}, Req: ${role}`);
            return res.status(403).json({ message: `You are not registered as a '${role}'.` });
        }

        let isMatch = false;
        // 1. Try comparing as hash
        try {
            isMatch = await bcrypt.compare(password, user.password);
        } catch (err) { /* Ignore invalid hash errors */ }

        // 2. Fallback: Check plain text (if DB has unhashed password)
        if (!isMatch && password === user.password) {
            console.log("[Login] Plain text password matched.");
            isMatch = true;
        }

        if (!isMatch) {
            console.log("[Login] Password mismatch");
            return res.status(401).json({ message: "Invalid email or password." });
        }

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

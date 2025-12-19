const express = require("express");
const router = express.Router();
// Controller se functions import karein (Import functions from the controller)
const { registerStudent, login } = require("../controllers/authController");
const crypto = require('crypto');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');
const PushToken = require('../models/PushToken'); // PushToken model ko import karein
const { protect } = require('../middleware/authMiddleware'); // Protect middleware ko import karein

// ✅ Register Route
// Ab yeh route controller mein likhe 'registerStudent' function ka istemal karega (This route will now use the 'registerStudent' function from the controller)
router.post("/register", registerStudent);

// ✅ Login Route
// Ab yeh route controller mein likhe 'login' function ka istemal karega (This route will now use the 'login' function from the controller)
router.post("/login", login);

// ✅ Save Push Notification Token
router.post('/save-push-token', protect, async (req, res) => {
    const { token } = req.body;
    if (!token) {
        return res.status(400).json({ message: 'Token is required.' });
    }
    try {
        // Find and update token for the logged-in user, or create a new one if it doesn't exist
        await PushToken.findOneAndUpdate({ user: req.user.id }, { token: token }, { upsert: true, new: true });
        res.status(200).json({ message: 'Token saved successfully.' });
    } catch (error) {
        res.status(500).json({ message: 'Server error while saving token.' });
    }
});

// ✅ FORGOT PASSWORD ROUTE
router.post("/forgot-password", async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email });

        // For security, always send a success-like response, even if user not found
        if (!user) {
            return res.status(200).json({ message: 'If an account exists, a reset code has been sent.' });
        }

        // Generate a 6-digit random token
        const resetToken = Math.floor(100000 + Math.random() * 900000).toString();

        // Hash the token and set it on the user model
        user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');

        // Set token expiration to 10 minutes from now
        user.passwordResetExpires = Date.now() + 10 * 60 * 1000;

        await user.save({ validateBeforeSave: false });

        // --- Create a professional email message ---
        const plainTextMessage = `Hello ${user.name},\n\nYou requested a password reset. Please use the following code to reset your password. The code is valid for 10 minutes.\n\nYour code is: ${resetToken}\n\nIf you did not request a password reset, please ignore this email.\n\nThanks,\nThe Student Attendance App Team`;

        const htmlMessage = `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px;">
              <h2 style="color: #007AFF; text-align: center;">Student Attendance App - Password Reset</h2>
              <p>Hello ${user.name},</p>
              <p>You requested a password reset. Please use the following code to reset your password. The code is valid for 10 minutes.</p>
              <div style="background-color: #f0f2f5; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
                <p style="font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 0; color: #1A202C;">${resetToken}</p>
              </div>
              <p>If you did not request a password reset, please ignore this email or contact support if you have concerns.</p>
              <hr style="border: none; border-top: 1px solid #eee;" />
              <p style="font-size: 0.9em; color: #777;">Thanks,<br/>The Student Attendance App Team</p>
            </div>
        `;

        try {
            // Send the email with both HTML and plain text versions
            await sendEmail({
                to: user.email,
                subject: 'Your Password Reset Code (Valid for 10 min)',
                text: plainTextMessage,
                html: htmlMessage
            });
        } catch (emailError) {
            // If email fails, reset the token fields in the DB to allow user to try again
            user.passwordResetToken = undefined;
            user.passwordResetExpires = undefined;
            await user.save({ validateBeforeSave: false });
            return res.status(500).json({ message: 'Error sending email. Please try again later.' });
        }

        res.status(200).json({ message: 'If an account exists, a reset code has been sent.' });

    } catch (error) {
        res.status(500).json({ message: 'An internal server error occurred.' });
    }
});

// ✅ RESET PASSWORD ROUTE
router.post("/reset-password", async (req, res) => {
    try {
        const { email, token, password } = req.body;

        // Hash the incoming token to match the one in the DB
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        // Find user by email, token, and ensure token has not expired
        const user = await User.findOne({
            email: email,
            passwordResetToken: hashedToken,
            passwordResetExpires: { $gt: Date.now() } // $gt means "greater than"
        });

        if (!user) {
            return res.status(400).json({ message: 'Token is invalid or has expired.' });
        }

        // Set the new password (the pre-save hook in User.js will hash it)
        user.password = password;
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        await user.save();

        res.status(200).json({ message: 'Password has been reset successfully.' });
    } catch (error) {
        res.status(500).json({ message: 'An internal server error occurred.' });
    }
});

module.exports = router;

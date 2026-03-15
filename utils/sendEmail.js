const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // 1) Create a transporter object using Gmail SMTP
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  // 2) Define the email options
  const mailOptions = {
    from: `"DigitalUpasthiti" <${process.env.EMAIL_USER}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    // You can also add an html version
    html: options.html
  };

  // 3) Verify transporter
  transporter.verify((error, success) => {
    if (error) {
      console.log("SMTP Error:", error);
    } else {
      console.log("SMTP Server is ready to send emails");
    }
  });

  // 4) Actually send the email
  try {
    await transporter.sendMail(mailOptions);
    console.log("OTP email sent successfully");
  } catch (error) {
    console.error("Error sending OTP email:", error);
    throw error; // Re-throw to handle in calling function
  }
};

// Dedicated function for sending OTP emails
const sendOTPEmail = async (email, otp) => {
  console.log("Generated OTP:", otp);

  await sendEmail({
    to: email,
    subject: "DigitalUpasthiti OTP Verification",
    text: `Your OTP is: ${otp}. This OTP will expire in 5 minutes.`,
    html: `
      <h2>OTP Verification</h2>
      <p>Your OTP is:</p>
      <h1>${otp}</h1>
      <p>This OTP will expire in 5 minutes.</p>
    `
  });
};

module.exports = { sendEmail, sendOTPEmail };
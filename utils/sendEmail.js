const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // 1) Create a transporter object using SMTP transport
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports like 587
    auth: {
      user: process.env.EMAIL_USER, // Your Gmail address from .env
      pass: process.env.EMAIL_PASS, // Your App Password from .env
    },
  });

  // 2) Define the email options
  const mailOptions = {
    from: `Student Attendance App <${process.env.EMAIL_USER}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    // You can also add an html version
    // html: '<b>Hello world?</b>'
  };

  // 3) Actually send the email
  await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;
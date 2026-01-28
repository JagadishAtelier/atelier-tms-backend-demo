// src/utils/mailer.js
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp-relay.brevo.com",
  port: parseInt(process.env.SMTP_PORT || "587", 10),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: { rejectUnauthorized: false },
  connectionTimeout: 80000,
});

// Optional: verify at startup (logs only)
transporter.verify((err, success) => {
  if (err) console.error("❌ SMTP Connection Failed:", err.message);
  else console.log("✅ SMTP Ready");
});

export const VERIFIED_SENDER = process.env.VERIFIED_SENDER || "task.ateliermanagement@gmail.com";
export default transporter;

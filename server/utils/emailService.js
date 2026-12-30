import nodemailer from "nodemailer";
import Notification from "../models/Notification.js";
import { emitUserNotification } from "../socket/socketHandler.js";

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const mailer = getTransporter();
  if (!mailer) {
    console.log(`[Email Preview -> ${to}] ${subject}: ${text || ""}`);
    return false;
  }

  try {
    await mailer.sendMail({
      from: process.env.EMAIL_FROM || `"SmartQueue" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error("Email send failed:", err.message);
    return false;
  }
};

export const notifyUser = async ({
  user,
  title,
  message,
  type = "system",
  emailSubject,
  emailHtml,
}) => {
  const userId = user._id || user;
  let emailSent = false;

  if (user?.email && emailSubject) {
    emailSent = await sendEmail({
      to: user.email,
      subject: emailSubject,
      text: message,
      html: emailHtml || `<p>${message}</p>`,
    });
  }

  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    emailSent,
  });

  emitUserNotification(userId.toString(), notification);
  return notification;
};

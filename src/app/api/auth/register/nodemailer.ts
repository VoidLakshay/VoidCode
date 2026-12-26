import nodemailer from "nodemailer";

interface Mail {
  from?: string;
  to: string;
  subject: string;
  html: string;
}

// Without Gmail credentials (a fresh local install) the mail is printed in the terminal,
// so you can still sign up and copy the code from there.
const printToTerminal = {
  async sendMail(mail: Mail) {
    const text = mail.html
      .replace(/<a\s[^>]*href="([^"]+)"[^>]*>/g, "$1 ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    console.log(`\n[email not configured] To: ${mail.to}\n${mail.subject}\n${text}\n`);
  },
};

function createGmailTransporter() {
  const gmail = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  gmail.verify((error) => {
    if (error) {
      console.log("SMTP ERROR:", error);
    } else {
      console.log("SMTP READY");
    }
  });

  return gmail;
}

const transporter: { sendMail(mail: Mail): Promise<unknown> } =
  process.env.EMAIL_USER && process.env.EMAIL_PASS ? createGmailTransporter() : printToTerminal;

export default transporter;

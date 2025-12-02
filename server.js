// server.js – Asterism Hiring Backend (for Render)

const express = require("express");
const multer = require("multer");
const nodemailer = require("nodemailer");
const PDFDocument = require("pdfkit");
const cors = require("cors");

const app = express();

// Allow your main website to call this API
app.use(
  cors({
    origin: "https://www.asterismservices.com",
  })
);

// Multer: store uploaded files in memory
const upload = multer({ storage: multer.memoryStorage() });

// POST /submit-application – main endpoint
app.post("/submit-application", upload.any(), async (req, res) => {
  try {
    const formData = req.body;
    const files = req.files || [];

    // Human-friendly labels for the PDF + email body
    const labelMap = {
      applicantName: "Applicant Name",
      fatherName: "Father's Name",
      address: "Address",
      contactNumber: "Contact Number (WhatsApp)",
      email: "Email",
      position: "Position Applied For",
      applicationDate: "Date of Application",
      experience: "Relevant Experience",
      signature: "Full Name as Digital Signature",
      agree: "Agreed to Terms & Conditions",
    };

    // 1) Build plain-text summary
    let textSummary =
      "Asterism Freight & Analytics – Job Application\n" +
      "----------------------------------------\n";

    for (const [field, label] of Object.entries(labelMap)) {
      const value = formData[field];
      textSummary += `${label}: ${value || "-"}\n`;
    }

    // 2) Create a PDF summary in memory
    const pdfBuffers = [];
    const doc = new PDFDocument();
    doc.on("data", (chunk) => pdfBuffers.push(chunk));
    doc.on("end", async () => {
      const pdfData = Buffer.concat(pdfBuffers);

      // 3) Email transport (Gmail) – credentials come from env vars
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.GMAIL_USER, // your Gmail
          pass: process.env.GMAIL_PASS, // 16-char app password
        },
      });

      // 4) Build attachments: PDF + user uploads
      const attachments = [
        {
          filename: "application-summary.pdf",
          content: pdfData,
        },
        ...files.map((file) => ({
          filename: file.originalname,
          content: file.buffer,
        })),
      ];

      // 5) Send email to HR
      await transporter.sendMail({
        from: `"Asterism Hiring Form" <${process.env.GMAIL_USER}>`,
        to: "anabia@asterismservices.com",
        subject:
          "New Job Application – " +
          (formData.applicantName || formData.fullName || "Unknown"),
        text: textSummary,
        attachments,
      });

      console.log("Email sent successfully");
      res.json({ success: true, message: "Application submitted and emailed." });
    });

    // Write content into PDF
    doc.fontSize(18).text("Job Application Summary", { underline: true });
    doc.moveDown();
    doc.fontSize(12);
    for (const [field, label] of Object.entries(labelMap)) {
      const value = formData[field];
      doc.text(`${label}: ${value || "-"}`);
    }
    doc.end();
  } catch (err) {
    console.error("Error handling submission:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
});

// Render will tell us which port to listen on
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


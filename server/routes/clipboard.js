import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import Clipboard from "../models/Clipboard.js";

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = "uploads/";
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer storage for uploaded files
const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});

// File size limit: 100MB
const upload = multer({ 
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB
  }
});

// Generate a unique random 4-digit code
async function generateUniqueCode() {
  let code;
  let exists = true;
  let attempts = 0;
  const maxAttempts = 10;

  // Try to generate a unique code
  while (exists && attempts < maxAttempts) {
    code = Math.floor(1000 + Math.random() * 9000).toString(); // 4-digit numeric code
    const existing = await Clipboard.findOne({ code });
    exists = !!existing;
    attempts++;
  }

  if (exists) {
    // Fallback: use timestamp-based code if random generation fails
    code = Date.now().toString().slice(-4);
  }

  return code;
}

/**
 * Upload a file
 */
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const code = await generateUniqueCode();
    const entry = new Clipboard({
      code,
      type: req.file.mimetype,
      filePath: req.file.path,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour expiry
    });
    await entry.save();
    res.json({ code });
  } catch (error) {
    console.error("Upload error:", error);
    // Clean up uploaded file if save fails
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error("Failed to delete file:", unlinkError);
      }
    }
    
    // Handle multer errors
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: "File size too large. Maximum size is 100MB." });
      }
      return res.status(400).json({ error: "File upload error: " + error.message });
    }
    
    res.status(500).json({ error: "Upload failed. Please try again." });
  }
});

/**
 * Upload a text snippet
 */
router.post("/text", async (req, res) => {
  try {
    if (!req.body.text || !req.body.text.trim()) {
      return res.status(400).json({ error: "Text content is required" });
    }

    const code = await generateUniqueCode();
    const entry = new Clipboard({
      code,
      type: "text",
      content: req.body.text,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour expiry
    });
    await entry.save();
    res.json({ code });
  } catch (error) {
    console.error("Text upload error:", error);
    res.status(500).json({ error: "Failed to save text. Please try again." });
  }
});

/**
 * Get metadata (text or file)
 */
router.get("/:code", async (req, res) => {
  try {
    const entry = await Clipboard.findOne({ code: req.params.code });

    if (!entry) {
      return res.status(404).json({ error: "Code not found" });
    }

    if (entry.expiresAt < Date.now()) {
      return res.status(404).json({ error: "This code has expired" });
    }

    if (entry.type === "text") {
      return res.json({ type: "text", content: entry.content });
    }

    // Determine file category
    const mimeType = entry.type;
    let fileCategory = "file";
    if (mimeType.startsWith("image/")) {
      fileCategory = "image";
    } else if (mimeType.startsWith("video/")) {
      fileCategory = "video";
    }

    // It's a file
    return res.json({
      type: entry.type,
      fileCategory,
      originalName: entry.originalName,
      fileSize: entry.fileSize || 0
    });
  } catch (error) {
    console.error("Retrieve error:", error);
    res.status(500).json({ error: "Failed to retrieve content" });
  }
});

/**
 * Download file binary or serve image/video
 */
router.get("/:code/download", async (req, res) => {
  try {
    const entry = await Clipboard.findOne({ code: req.params.code });

    if (!entry || entry.expiresAt < Date.now() || entry.type === "text") {
      return res.status(404).json({ error: "Not found or expired" });
    }

    const filePath = path.resolve(entry.filePath);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "File not found" });
    }

    // Always trigger download for all file types
    res.setHeader("Content-Type", entry.type);
    res.setHeader("Content-Disposition", `attachment; filename="${entry.originalName}"`);
    res.sendFile(filePath);
  } catch (error) {
    console.error("Download error:", error);
    res.status(500).json({ error: "Download failed" });
  }
});

export default router;

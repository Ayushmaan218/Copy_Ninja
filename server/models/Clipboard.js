import mongoose from "mongoose";

const clipboardSchema = new mongoose.Schema({
  code: { type: String, unique: true },
  type: String,
  content: String,
  filePath: String,
  originalName: String,
  fileSize: Number,
  createdAt: { type: Date, default: Date.now },
  expiresAt: Date
});

export default mongoose.model("Clipboard", clipboardSchema);

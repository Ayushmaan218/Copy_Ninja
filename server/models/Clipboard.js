import mongoose from "mongoose";

const clipboardSchema = new mongoose.Schema({
  code: { type: String, unique: true },
  type: String,
  content: String,
  filePath: String,
  originalName: String,
  fileSize: Number,
  pin: String,
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, index: { expires: 0 } }
});

export default mongoose.model("Clipboard", clipboardSchema);

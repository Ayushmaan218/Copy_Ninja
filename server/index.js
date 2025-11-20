import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import clipboardRoutes from "./routes/clipboard.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, "../client/dist");

// Enable CORS only in development (Vite dev server)
if (process.env.NODE_ENV !== "production") {
  app.use(cors());
}

// Security and performance
app.use(helmet());
app.use(compression());
app.use(express.json({ limit: "1mb" }));
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 });
app.use("/api", limiter);
app.use("/uploads", express.static("uploads"));
app.use("/api/clipboard", clipboardRoutes);

// Serve frontend build in production
app.use(express.static(distPath));

// Health endpoint
app.get("/", (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

// SPA fallback for non-API GET routes
app.use((req, res, next) => {
  if (req.method !== "GET") return next();
  if (req.path.startsWith("/api/")) return next();
  return res.sendFile(path.join(distPath, "index.html"));
});

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log("Server running on port 5000"));
  })
  .catch(console.error);

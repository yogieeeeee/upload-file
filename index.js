import express from "express";
import multer from "multer";
import { fileTypeFromFile } from "file-type";
import fs from "fs/promises";
import path from "path";

const app = express();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./uploads");
  },
  filename: function (req, file, cb) {
    const fileExtension = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);

    cb(null, uniqueSuffix + fileExtension);
  }
});

const upload = multer({ storage: storage });

app.post("/api/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  try {
    // File size validation (max 5MB)
    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes
    if (req.file.size > MAX_FILE_SIZE) {
      await fs.unlink(req.file.path);
      return res.status(400).json({
        error: "File size exceeds the maximum allowed limit of 5MB"
      });
    }

    // Detect actual MIME type
    const fileType = await fileTypeFromFile(req.file.path);

    // Validate file type (allow JPG and PNG)
    const allowedMimeTypes = ["image/jpeg", "image/png"];
    const allowedExtensions = ["jpg", "jpeg", "png"];

    if (
      !fileType ||
      !allowedMimeTypes.includes(fileType.mime) ||
      !allowedExtensions.includes(fileType.ext)
    ) {
      // Delete file if not allowed type
      await fs.unlink(req.file.path);
      return res.status(400).json({
        error: "File type not allowed. Only JPG and PNG files are permitted."
      });
    }

    res.json({
      ...req.file,
      detectedMimeType: fileType.mime,
      detectedExtension: fileType.ext
    });
  } catch (error) {
    // Delete file if error occurs
    await fs.unlink(req.file.path).catch(console.error);
    res.status(500).json({ error: "Failed to detect file type" });
  }
});

app.listen(3100, () => {
  console.log("Server running on port 3100...");
});

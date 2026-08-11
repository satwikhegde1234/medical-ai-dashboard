const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");
const MedicalImage = require("../models/MedicalImage");
const { auth, allowRoles } = require("../middleware/auth");

const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    cb(null, allowed.includes(file.mimetype));
  }
});

router.get("/", auth, async (req, res) => {
  try {
    const images = await MedicalImage.find()
      .populate("uploadedBy", "name email role")
      .sort({ createdAt: -1 });
    res.json(images);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post(
  "/upload",
  auth,
  allowRoles("admin", "doctor", "radiologist"),
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: "Please upload a JPG, PNG or WEBP image" });

      const record = await MedicalImage.create({
        patientName: req.body.patientName,
        patientId: req.body.patientId,
        modality: req.body.modality || "X-Ray",
        bodyPart: req.body.bodyPart || "Chest",
        originalName: req.file.originalname,
        fileName: req.file.filename,
        imageUrl: `/uploads/${req.file.filename}`,
        uploadedBy: req.user.id
      });

      const form = new FormData();
      form.append("image", fs.createReadStream(req.file.path));

      try {
        const ml = await axios.post(
          `${process.env.PYTHON_API_URL || "http://127.0.0.1:8000"}/predict`,
          form,
          { headers: form.getHeaders(), timeout: 20000 }
        );

        record.aiResult = ml.data;
        record.status = "analyzed";
        await record.save();
      } catch (mlError) {
        record.aiResult = {
          label: "Analysis unavailable",
          anomalyScore: 0,
          confidence: 0,
          explanation: "Python ML service is not running. Start python-ml/app.py."
        };
        await record.save();
      }

      res.status(201).json(record);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

router.get("/:id", auth, async (req, res) => {
  try {
    const image = await MedicalImage.findById(req.params.id).populate("uploadedBy", "name email role");
    if (!image) return res.status(404).json({ message: "Image not found" });
    res.json(image);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

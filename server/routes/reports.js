const router = require("express").Router();
const Report = require("../models/Report");
const MedicalImage = require("../models/MedicalImage");
const { auth, allowRoles } = require("../middleware/auth");

router.get("/", auth, async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("image")
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", auth, allowRoles("admin", "doctor", "radiologist"), async (req, res) => {
  try {
    const { imageId, findings, impression, recommendation } = req.body;
    const image = await MedicalImage.findById(imageId);
    if (!image) return res.status(404).json({ message: "Medical image not found" });

    const report = await Report.create({
      image: imageId,
      patientName: image.patientName,
      findings,
      impression,
      recommendation,
      createdBy: req.user.id
    });

    image.status = "reviewed";
    await image.save();

    res.status(201).json(report);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

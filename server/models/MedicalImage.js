const mongoose = require("mongoose");

const medicalImageSchema = new mongoose.Schema(
  {
    patientName: { type: String, required: true },
    patientId: { type: String, required: true },
    modality: { type: String, default: "X-Ray" },
    bodyPart: { type: String, default: "Chest" },
    originalName: String,
    fileName: String,
    imageUrl: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["uploaded", "analyzed", "reviewed"],
      default: "uploaded"
    },
    aiResult: {
      label: String,
      anomalyScore: Number,
      confidence: Number,
      explanation: String
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("MedicalImage", medicalImageSchema);

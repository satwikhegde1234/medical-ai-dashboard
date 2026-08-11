const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    image: { type: mongoose.Schema.Types.ObjectId, ref: "MedicalImage", required: true },
    patientName: String,
    findings: String,
    impression: String,
    recommendation: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Report", reportSchema);

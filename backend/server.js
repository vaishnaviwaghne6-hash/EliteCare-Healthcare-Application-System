require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const { testConnection } = require("./config/db");
const { errorHandler, notFound } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const adminRoutes = require("./routes/adminRoutes");
const hospitalRoutes = require("./routes/hospitalRoutes");
const aiRoutes = require("./routes/aiRoutes");
const wellnessRoutes = require("./routes/wellnessRoutes"); // NEW

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(morgan("dev"));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "elitecare-backend",
    time: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/hospitals", hospitalRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/wellness", wellnessRoutes); // NEW

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 EliteCare backend running on http://localhost:${PORT}`);
  testConnection();
});
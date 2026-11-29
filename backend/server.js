
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";

import authRoutes from "./routes/authRoutes.js";
import coffeeRoutes from "./routes/coffeeRoutes.js";
import sanitizeErrorMessage from "./utils/sanitizeErrorMessage.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env"), quiet: true });

const app = express();

app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error("Origin is not allowed by CORS"));
  }
}));

app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
  res.json({ success: true, message: "BREWVote API is running" });
});

app.get("/api/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "BREWVote API is working"
      : "Database connection is unavailable",
    database: databaseConnected ? "connected" : "disconnected"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/coffees", coffeeRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

app.use((error, req, res, next) => {
  console.error("Server error:", error.message);
  const status = error.status || error.statusCode || 500;
  res.status(status).json({
    success: false,
    message: status < 500 ? error.message : "Internal server error"
  });
});

// Server configuration
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000
  });
  console.log("MongoDB connected successfully");

  const server = app.listen(PORT, () => {
    console.log(`BREWVote server running on port ${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      mongoose.disconnect().then(
        () => process.exit(0),
        (error) => {
          console.error("MongoDB shutdown failed:", error.message);
          process.exit(1);
        }
      );
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
};

startServer().catch((error) => {
  const serverErrors = Array.from(error.reason?.servers?.values() || [])
    .map((server) => server.error)
    .filter(Boolean);
  const details = [...new Set(serverErrors.map((server) =>
    `${server.name}${server.code ? ` (${server.code})` : ""}`
  ))];

  console.error(
    "Server startup failed:",
    error.name,
    sanitizeErrorMessage(error)
  );
  if (details.length) {
    console.error("MongoDB server selection errors:", details.join(", "));
  }
  process.exitCode = 1;
});

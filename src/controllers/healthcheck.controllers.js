// src/controllers/health.controller.js
import os from "os";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";

// safe load of package.json for all Node versions
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pkg = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../package.json"), "utf-8")
);

export const healthCheck = async (req, res) => {
  const start = process.hrtime();

  // Check DB connection state
  let dbStatus = "disconnected";
  try {
    switch (mongoose.connection.readyState) {
      case 1:
        dbStatus = "connected";
        break;
      case 2:
        dbStatus = "connecting";
        break;
      case 3:
        dbStatus = "disconnecting";
        break;
      default:
        dbStatus = "disconnected";
    }
  } catch {
    dbStatus = "unknown";
  }

  const memoryUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  const [s, ns] = process.hrtime(start);
  const responseTime = (s * 1000 + ns / 1e6).toFixed(2) + " ms";

  res.status(200).json({
    status: "ok",
    message: "expresstube is healthy and running smoothly 🚀",
    environment: process.env.NODE_ENV || "development",
    appVersion: pkg.version,
    uptime: process.uptime().toFixed(2) + "s",
    pid: process.pid,
    system: {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      cpuModel: os.cpus()[0].model,
      cpuCount: os.cpus().length,
      totalMemory: (os.totalmem() / 1024 / 1024).toFixed(2) + " MB",
      freeMemory: (os.freemem() / 1024 / 1024).toFixed(2) + " MB",
    },
    usage: {
      memory: {
        rss: (memoryUsage.rss / 1024 / 1024).toFixed(2) + " MB",
        heapUsed: (memoryUsage.heapUsed / 1024 / 1024).toFixed(2) + " MB",
        external: (memoryUsage.external / 1024 / 1024).toFixed(2) + " MB",
      },
      cpu: {
        user: (cpuUsage.user / 1000).toFixed(2) + " ms",
        system: (cpuUsage.system / 1000).toFixed(2) + " ms",
      },
    },
    dbStatus,
    nodeVersion: process.version,
    responseTime,
    timestamp: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
  });
};



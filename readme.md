# 🎬 Express (2) — expresstube  
> A blend of Blog + Video platform built with Express.js, MongoDB & Cloudinary.  
> Backend hosted on **Render**, DB on **MongoDB Atlas**, media on **Cloudinary**.
---

## 🚀 Overview
- Upload and manage **videos** and **blogs**.
- Basic integration with **Next.js frontend** (partial compatibility).
- Cloudinary used for secure media uploads.
- Health check and system diagnostics built-in.
- Testing deployment with Render to understand backend hosting behavior.
---

## ⚙️ Stack
| Component | Technology |
|------------|-------------|
| Backend | Node.js + Express.js |
| Database | MongoDB Atlas (`expresscluster1`) |
| Media | Cloudinary (`ddrn` account) |
| Deployment | Render (`https://express-i1qo.onrender.com`) |
| Port | `8000` |
| Frontend | Next.js (in progress) |
---

## 🔗 Endpoints
 `/api/v1/health` | `GET` | Server health, uptime, memory, DB |
---

## 🧠 Health Check Example

```bash
curl -X GET http://localhost:8000/api/v1/health
````

**Expected response:**
```json
{
  "status": "ok",
  "message": "expresstube is healthy and running smoothly 🚀",
  "environment": "expresstube",
  "appVersion": "1.0.0",
  "uptime": "6.74s",
  "pid": 41977,
  "system": {
    "hostname": "Macbook.local",
    "platform": "darwin",
    "arch": "arm64",
    "cpuModel": "Apple M1",
    "cpuCount": 8,
    "totalMemory": "8192.00 MB",
    "freeMemory": "162.30 MB"
  },
  "usage": {
    "memory": {
      "rss": "100.59 MB",
      "heapUsed": "28.46 MB",
      "external": "19.84 MB"
    },
    "cpu": { 
      "user": "747.53 ms",
      "system": "153.84 ms"
    }
  },
  "dbStatus": "connected",
  "nodeVersion": "v22.12.0",
  "responseTime": "0.11 ms",
  "timestamp": "30/10/2025, 10:29:59 pm"
}
```
---

## 🧩 Notes
*  MongoDB connection tested locally 
* Frontend (Next.js) not used; future goal → merge both.
* Previous Date of revision: **Wednesday, 20 Aug 2025**
* Present Date of revision: **30 Oct 2025**
* Repo: [github.com/cureerel/express](https://github.com/cureerel/express)
---

## 🧰 Quick Commands
```bash
# Clone repo
git clone https://github.com/cureerel/express.git
cd express

# Install deps
npm install

# Run locally
npm run dev

# Check health
curl -X GET http://localhost:8000/api/v1/health
```

---

### 🧾 Status

* ✅ Upload Video — 
* ✅ Upload Blog — 
* ⚠️ Next.js Frontend — 
* ⚙️ Render — 
* 🧠 Health — localhost  Active

---

**Next Step:**

> not defined
import { Router } from "express";
import authMiddleware from "../middlewares/auth.middelwares.js";
import { upload } from "../middlewares/multer.middlewares.js";

import {
  getAllVideos,
  publishAVideo,
  getVideoById,
  deleteVideo,
  updateVideo,
  getVideosBySearch,
} from "../controllers/video.controllers.js";





const router = Router();

//#region Routes
router.post(
  "/upload",
  authMiddleware,
  upload.fields([
    {
      name: "video",
      maxCount: 1,
    },
    {
      name: "thumbnail",
      maxCount: 1,
    },
  ]),
  publishAVideo
);

router.get("/feed", authMiddleware, getAllVideos);
router.get("/search", authMiddleware, getVideosBySearch);
router.get("/:videoId", authMiddleware, getVideoById);
router.delete("/:videoId", authMiddleware, deleteVideo);

router.patch("/update-video/:videoId", authMiddleware, updateVideo);
//#endregion

export default router;
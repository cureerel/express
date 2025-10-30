import {
  getLikedVideos,
  toggleCommentLike,
  toggleVideoLike,
} from "../controllers/like.controllers.js";
import { Router } from "express";
import authMiddleware from "../middlewares/auth.middelwares.js";

const router = Router();

router.get("/liked-videos", authMiddleware, getLikedVideos);
router.post("/video/:videoId", authMiddleware, toggleVideoLike);
router.post("/like/:id", authMiddleware, toggleCommentLike);
export default router;

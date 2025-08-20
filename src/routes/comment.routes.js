import { Router } from "express";
import {
  addComment,
  deleteComment,
  getVideoComments,
} from "../controllers/comment.controllers.js";
import authMiddleware from "../middlewares/auth.middelwares.js";
const router = Router();

router.get("/comments/:videoId", authMiddleware, getVideoComments);
router.post("/add/:videoId", authMiddleware, addComment);
router.delete("/delete/:id", authMiddleware, deleteComment);

export default router;
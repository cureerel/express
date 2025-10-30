import { Router } from "express";
import {
  loginUser,
  registerUser,
  logoutUser,
  getMe,
  updateCoverImage,
  updateAvatar,
} from "../controllers/user.controllers.js";
import { upload } from "../middlewares/multer.middlewares.js";
import authMiddleware from "../middlewares/auth.middelwares.js";

const router = Router();
router.post(
  "/register",
  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  registerUser
);

router.route("/login").post(loginUser);
router.route("/me").post(authMiddleware, getMe);
router.route("/logout").post(authMiddleware, logoutUser);

router
  .route("/update-avatar")
  .post(authMiddleware, upload.single("avatar"), updateAvatar);

router
  .route("/update-cover-image")
  .post(authMiddleware, upload.single("coverImage"), updateCoverImage);

export default router;

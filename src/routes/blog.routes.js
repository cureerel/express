import { Router } from "express";
import {
  createPost,
  updatePost,
  getFreePublishedBlogs,
  getBlogBySlug,
  incrementBlogViews,
  getUserBlogs,
  getBlogById,
  searchBlogs
} from "../controllers/blog.controllers.js";

import authMiddleware from "../middlewares/auth.middelwares.js";

const router = Router();

router.route("/create").post(authMiddleware, createPost); //secured
router.route("/getpost").get(getFreePublishedBlogs);

router.route("/getpost/:slug").get(getBlogBySlug);
router.route("/:id").patch(authMiddleware, updatePost);

router.route("/mine").get(authMiddleware, getUserBlogs);
router.route("/increment-views/:slug").post(incrementBlogViews);

router.route("/:id").get(authMiddleware, getBlogById).patch(authMiddleware, updatePost);

router.route("/search").get(searchBlogs); // New route



export default router;
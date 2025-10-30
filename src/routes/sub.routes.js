import { Router } from "express";
import authMiddleware from "../middlewares/auth.middelwares.js";
import {
  getSubscribedChannels,
  getUserChannelSubscribers,
  subscribe,
  unSubscribe,
} from "../controllers/sub.controllers.js";

const router = Router();
router.use(authMiddleware); // Apply verifyJWT middleware to all routes in this file

router
  .route("/c")
  .get(getSubscribedChannels)
  .post(subscribe)
  .delete(unSubscribe);

router.get("/u/:subscriberId", getUserChannelSubscribers);

export default router;

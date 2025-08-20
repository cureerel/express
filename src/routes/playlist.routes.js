import { Router } from "express";

import {
  createPlaylist,
  getUserPlaylists,
  addVideoToPlaylist,
  getPlaylistById,
  deletePlaylist,
  updatePlaylist,
  removeVideoFromPlaylist,
} from "../controllers/playlist.controllers.js";

import authMiddleware from "../middlewares/auth.middelwares.js";

const router = Router();

//#region Get Routes
router.get("/playlists", authMiddleware, getUserPlaylists);
router.get("/p/:id", authMiddleware, getPlaylistById);
//#endregion

//#region Post Routes
router.post("/create", authMiddleware, createPlaylist);
router.post("/playlist", authMiddleware, addVideoToPlaylist);
//#endregion

//#region Patch Routes
router.patch("/update/:playlistId", authMiddleware, updatePlaylist);
//#endregion

//#region Delete Routes
router.delete("/delete/:playlistId", authMiddleware, deletePlaylist);
router.delete("/remove-video/:playlistId", authMiddleware, removeVideoFromPlaylist);
//#endregion

export default router;
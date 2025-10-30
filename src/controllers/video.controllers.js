import { Video } from "../models/video.models.js";
import { User } from "../models/user.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  uploadOnCloudinary,
  deleteFromCloudinary,
  uploadVideoOnCloudinary,
  checkResourceExists,
  getPublicIdFromUrl,
} from "../utils/cloudinary.js";
import { escapeRegex } from "../utils/validation.utils.js";

//#region Get All Videos
const getAllVideos = asyncHandler(async (req, res) => {
  const { page, limit, query, sortBy, sortType, userId } = req.query;
  //TODO: get all videos based on query, sort, pagination
  try {
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;

    const videos = await Video.find()
      .populate(
        "owner",
        " -password -email -refreshToken -fullname -coverImage -createdAt -updatedAt"
      )
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    if (!videos) {
      throw new ApiError(404, "No videos found");
    }

    console.log("VIDEOS", videos);
    res.status(200).json(new ApiResponse(200, videos, "Videos fetched"));
  } catch (error) {
    throw new ApiError(500, "Failed to fetch videos", error);
  }
});
//#endregion

//#region Publish a Video
const publishAVideo = asyncHandler(async (req, res) => {
  const { title, description, isPublished } = req.body;
  const videoLocalPath = req.files?.video?.[0]?.path;
  const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

  if (!videoLocalPath || !thumbnailLocalPath) {
    throw new ApiError(400, "Video and thumbnail files are required");
  }

  let uploadedVideo = null;
  let uploadedThumbnail = null;

  try {
    const user = await User.findById(req.user?._id);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    console.log("Starting file uploads...");

    // Upload files to Cloudinary in parallel
    const [thumbnail, video] = await Promise.all([
      uploadOnCloudinary(thumbnailLocalPath, user.folderId || "thumbnails"),
      uploadVideoOnCloudinary(videoLocalPath, user.folderId || "videos"),
    ]);

    // Store uploaded resources for cleanup if needed
    uploadedThumbnail = thumbnail;
    uploadedVideo = video;

    console.log("Upload results:", {
      videoUploaded: !!video,
      thumbnailUploaded: !!thumbnail,
    });

    if (!video || !thumbnail) {
      throw new ApiError(500, "Failed to upload files to Cloudinary");
    }

    console.log("Creating video document...");

    // Create and save video - FIXED: Matching your exact schema
    const newVideo = new Video({
      title: title || "New Video",
      description: description || "",
      duration: video.duration || 0,
      isPublished: isPublished === "true" || isPublished === true,
      owner: user._id,
      thumbnail: thumbnail.secure_url, // Matches schema: thumbnail (String)
      videofile: video.secure_url, // FIXED: videofile (lowercase 'f') to match schema
    });

    const savedVideo = await newVideo.save();
    console.log("Video saved successfully:", savedVideo._id);

    res
      .status(201)
      .json(new ApiResponse(201, savedVideo, "Video published successfully"));
  } catch (error) {
    console.error("Video publishing error:", error);

    // Clean up uploaded files if video creation fails
    if (uploadedVideo && uploadedVideo.public_id) {
      console.log("Cleaning up uploaded video:", uploadedVideo.public_id);
      try {
        await cloudinary.uploader.destroy(uploadedVideo.public_id, {
          resource_type: "video",
        });
        console.log("Video cleanup successful");
      } catch (cleanupErr) {
        console.warn("Video cleanup failed:", cleanupErr.message);
      }
    }

    if (uploadedThumbnail && uploadedThumbnail.public_id) {
      console.log(
        "Cleaning up uploaded thumbnail:",
        uploadedThumbnail.public_id
      );
      try {
        await cloudinary.uploader.destroy(uploadedThumbnail.public_id);
        console.log("Thumbnail cleanup successful");
      } catch (cleanupErr) {
        console.warn("Thumbnail cleanup failed:", cleanupErr.message);
      }
    }

    // Re-throw the original error
    throw new ApiError(
      error.statusCode || 500,
      error.message || "Failed to publish video"
    );
  }
});
//#endregion

//#region Get Video By Id
const getVideoById = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  //TODO: get video by id

  try {
    const loggedInUser = await User.findById(req.user?._id);

    const video = await Video.findById({ _id: videoId }).populate(
      "owner",
      "-password -email"
    );

    if (!video) {
      throw new ApiError(404, "Video not found");
    }

    console.log("Video views before: ", video?.views);

    //Add a view to the video, we later can implement a similiar mechanic to youtube where the user can only add a view every 3-5min of leaving and revisiting the video
    video.views += 1;
    await video.save();

    console.log("Video views after: ", video?.views);
    const isOwner =
      video.owner._id.toString() === loggedInUser._id.toString() ? true : false;

    if (!isOwner) {
      loggedInUser.watchHistory.push(video._id);
      await loggedInUser.save();
      console.log(loggedInUser.watchHistory);
    }

    return res
      .status(200)
      .json(new ApiResponse(200, { ...video, isOwner }, "Video Retrieved"));
  } catch (error) {
    throw new ApiError(500, "Error fetching video", error);
  }
});
//#endregion

//#region Update Video
const updateVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  //TODO: update video details like title, description, thumbnail
  const { title, description, thumbnail } = req.body;

  const updatedVideo = await Video.findByIdAndUpdate(
    videoId,
    {
      title,
      description,
      thumbnail,
    },
    // new: true so it returns us the newely updated document
    { new: true }
  );

  res
    .status(200)
    .json(
      new ApiResponse(200, updatedVideo, "Video details updated successfully")
    );
});
//#endregion

//#region Delete Video
const deleteVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  try {
    const videoToDelete = await Video.findByIdAndDelete({ _id: videoId });

    //Send empty data but optionally could send back the video to delete if the front end wants to display some info etc, or maybe add to extra database for deletd videos etc
    return res.status(200).json(new ApiResponse(200, {}, "Video deleted"));
  } catch (error) {
    throw new ApiError(500, "Error deleting video", error);
  }
});
//#endregion

//#region Toggle Publish Status
const togglePublishStatus = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
});
//#endregion

//#region Get Videos By Search
const getVideosBySearch = asyncHandler(async (req, res) => {
  const { query } = req.query;

  try {
    const safeQuery = escapeRegex(query);
    if (!safeQuery) {
      throw new ApiError(400, "Query required");
    }

    const videos = await Video.find({
      title: { $regex: safeQuery, $options: "i" }, // case-insensitive search
    })
      .limit(10)
      .populate("owner", "-password -email");

    return res.status(200).json(new ApiResponse(200, videos, "Videos Fetched"));
  } catch (err) {
    throw new ApiError(500, "Error getting videos", err);
  }
});
//#endregion

export {
  getAllVideos,
  publishAVideo,
  getVideoById,
  updateVideo,
  deleteVideo,
  togglePublishStatus,
  getVideosBySearch,
};

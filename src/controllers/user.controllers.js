import { User } from "../models/user.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";

//tokens
const generateAccessAndRefreshTokens = async (userId) => {
  try {
    const user = await User.findById(userId);

    if (!user)
      throw new ApiError(404, "User not found during token generation");

    if (
      typeof user.generateAccessToken !== "function" ||
      typeof user.generateRefreshToken !== "function"
    )
      throw new ApiError(
        500,
        "Token generation methods not defined on User model"
      );

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    console.error("🔐 Token generation error:", error);
    throw new ApiError(500, error.message || "Error while generating tokens");
  }
};

// register
const registerUser = asyncHandler(async (req, res) => {
  const { fullname, email, username, password } = req.body;

  if (!fullname?.trim()) throw new ApiError(400, "Full name is required");
  if (!email?.trim()) throw new ApiError(400, "Email is required");
  if (!username?.trim()) throw new ApiError(400, "Username is required");
  if (!password) throw new ApiError(400, "Password is required");

  const existUser = await User.findOne({ $or: [{ username }, { email }] });
  if (existUser) throw new ApiError(409, "User already exists");

  //handling files that stored inDisk using middleware multer
  const avatarPath = req.files?.avatar?.[0]?.path;
  const coverPath = req.files?.coverImage?.[0]?.path;

  if (!avatarPath) throw new ApiError(400, "Avatar file is required");

  const avatar = await uploadOnCloudinary(avatarPath);
  const coverImage = coverPath ? await uploadOnCloudinary(coverPath) : null;

  if (!avatar?.url) throw new ApiError(400, "Avatar upload failed");

  const user = await User.create({
    fullname,
    avatar: avatar.url,
    coverImage: coverImage?.url || "",
    email,
    password,
    username: username.toLowerCase(),
  });

  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );
  if (!createdUser) throw new ApiError(500, "Failed to create user");

  return res
    .status(201)
    .json(new ApiResponse(201, createdUser, "User registered successfully"));
});

//login
const loginUser = asyncHandler(async (req, res) => {
  const { email, username, password } = req.body;
  if (!req.body) throw new ApiError(400, "Request body is required");

  if (!email && !username)
    throw new ApiError(400, "Username or email is required");
  if (!password) throw new ApiError(400, "Password is required");

  const user = await User.findOne({ $or: [{ username }, { email }] });
  if (!user) throw new ApiError(404, "User does not exist");

  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) throw new ApiError(401, "Invalid password");

  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
    user._id
  );

  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  const options = {
    httpOnly: true,
    sameSite: "Lax", // safer default for localhost
    secure: false,
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json({
      statusCode: 200,
      data: {
        user: loggedInUser,
        accessToken,
        refreshToken,
      },
      message: "User logged in successfully",
      success: true,
    });
});

//get me
const getMe = (req, res) => {
  if (!req.user) {
    console.warn("[getMe] No user in req.user");
    return res.status(401).json({ success: false, message: "Not logged in" });
  }

  // Debug details
  console.debug("[getMe] Full req.user:", req.user);
  console.debug("[getMe] User ID:", req.user._id);
  console.debug("[getMe] IssuedAt:", req.user.iat, " Exp:", req.user.exp);

  // Respond
  res.status(200).json({
    success: true,
    data: req.user,
  });
};

const logoutUser = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "User ID missing" });
    }

    // Remove refreshToken from DB (use $unset to ensure deletion)
    const result = await User.findByIdAndUpdate(
      userId,
      { $unset: { refreshToken: 1 } },
      { new: true }
    );

    if (!result) {
      console.log("User not found in DB:", userId);
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Clear cookies
    res
      .clearCookie("accessToken", {
        // Use clearCookie instead of setting expires
        httpOnly: true,
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
        secure: process.env.NODE_ENV === "production",
      })
      .clearCookie("refreshToken", {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
        secure: process.env.NODE_ENV === "production",
      })
      .status(200)
      .json({ success: true, message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error:", err);
    res.status(500).json({ success: false, message: "Logout failed" });
  }
};

const updateCoverImage = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  if (!userId) throw new ApiError(401, "Unauthorized: User not authenticated");

  // Expecting single upload
  const coverPath = req.file?.path;
  if (!coverPath) throw new ApiError(400, "Cover image file is required");

  // Upload to Cloudinary
  const coverImage = await uploadOnCloudinary(coverPath);
  if (!coverImage?.url) {
    // cleanup local file if upload failed
    fs.existsSync(coverPath) && fs.unlinkSync(coverPath);
    throw new ApiError(500, "Cover image upload failed");
  }

  const user = await User.findById(userId);
  if (!user) {
    fs.existsSync(coverPath) && fs.unlinkSync(coverPath);
    throw new ApiError(404, "User not found");
  }

  // If old cover exists, delete from Cloudinary
  if (user.coverImage) {
    try {
      await deleteFromCloudinary(user.coverImage);
    } catch (err) {
      console.warn("[updateCoverImage] Cloudinary delete failed:", err.message);
    }
  }

  // Update user with new cover image
  user.coverImage = coverImage.url;
  await user.save();

  // Delete local temp file
  fs.existsSync(coverPath) && fs.unlinkSync(coverPath);

  const updatedUser = await User.findById(userId).select(
    "-password -refreshToken"
  );
  if (!updatedUser) throw new ApiError(500, "Failed to fetch updated user");

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedUser, "Cover image updated successfully")
    );
});

const updateAvatar = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  if (!userId) throw new ApiError(401, "Unauthorized: User not authenticated");

  // Expect single avatar file
  const avatarPath = req.file?.path;
  if (!avatarPath) throw new ApiError(400, "Avatar file is required");

  // Upload to Cloudinary
  const avatar = await uploadOnCloudinary(avatarPath);
  if (!avatar?.url) {
    fs.existsSync(avatarPath) && fs.unlinkSync(avatarPath);
    throw new ApiError(500, "Avatar upload failed");
  }

  const user = await User.findById(userId);
  if (!user) {
    fs.existsSync(avatarPath) && fs.unlinkSync(avatarPath);
    throw new ApiError(404, "User not found");
  }

  // Delete old avatar from Cloudinary if exists
  if (user.avatar) {
    try {
      await deleteFromCloudinary(user.avatar);
    } catch (err) {
      console.warn("[updateAvatar] Cloudinary delete failed:", err.message);
    }
  }

  // Update user with new avatar
  user.avatar = avatar.url;
  await user.save();

  // Delete local temp file
  fs.existsSync(avatarPath) && fs.unlinkSync(avatarPath);

  const updatedUser = await User.findById(userId).select(
    "-password -refreshToken"
  );
  if (!updatedUser) throw new ApiError(500, "Failed to fetch updated user");

  return res
    .status(200)
    .json(new ApiResponse(200, updatedUser, "Avatar updated successfully"));
});

export {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  updateCoverImage,
  updateAvatar,
};

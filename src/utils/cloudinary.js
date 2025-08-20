import dotenv from 'dotenv';
dotenv.config();
import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";

// Configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Upload image to Cloudinary
const uploadOnCloudinary = async (localFilePath, folder = "cover_images") => {
  if (!localFilePath) return null;

  try {
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto",
      folder, // Organize images in a folder
    });
    
    console.log("Cloudinary upload successful:", response.url);

    // Remove local file after upload
    try {
      await fs.unlink(localFilePath);
    } catch (unlinkErr) {
      console.warn("Failed to delete local file:", unlinkErr.message);
    }

    return response;
  } catch (error) {
    console.error("Upload to Cloudinary failed:", error.message);
    
    // Clean up local file if it exists
    try {
      await fs.unlink(localFilePath);
    } catch (unlinkErr) {
      console.warn("Failed to delete local file:", unlinkErr.message);
    }
    
    return null;
  }
};

// Extract public ID from Cloudinary URL
const getPublicIdFromUrl = (url) => {
  if (!url) return null;
  
  try {
    const parts = url.split("/");
    const filename = parts[parts.length - 1];
    const folderName = parts[parts.length - 2];
    
    // Remove file extension and include folder in public ID
    const publicIdWithoutExtension = filename.split(".")[0];
    return `${folderName}/${publicIdWithoutExtension}`;
  } catch (error) {
    console.error("Error extracting public ID from URL:", error);
    return null;
  }
};

// Enhanced delete function that handles both images and videos
const deleteFromCloudinary = async (resourceUrl, resourceType = "image") => {
  try {
    if (!resourceUrl) {
      console.warn("No resource URL provided for deletion");
      return;
    }

    const publicId = getPublicIdFromUrl(resourceUrl);
    if (!publicId) {
      console.warn("Could not extract public ID from URL:", resourceUrl);
      return;
    }

    const deleteOptions = {
      resource_type: resourceType === "video" ? "video" : "image"
    };

    const result = await cloudinary.uploader.destroy(publicId, deleteOptions);
    console.log(`Deleted ${resourceType} from Cloudinary: ${publicId}`, result);
    
    return result;
  } catch (error) {
    console.warn(`Error deleting ${resourceType} from Cloudinary:`, error.message);
    // Log warning but don't throw to avoid blocking updates
  }
};

const uploadVideoOnCloudinary = async (localFilePath, folder = "video") => {
  try {
    if (!localFilePath) return null;

    const result = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "video",
      folder,
      // Add some video-specific options
      eager: [
        { streaming_profile: "hd", format: "m3u8" }
      ],
      eager_async: true
    });

    // Clean up local file
    try {
      await fs.unlink(localFilePath);
    } catch (unlinkErr) {
      console.warn("Failed to delete local file:", unlinkErr.message);
    }

    return result;
  } catch (error) {
    // Clean up local file on error
    try {
      await fs.unlink(localFilePath);
    } catch (unlinkErr) {
      console.warn("Failed to delete local file:", unlinkErr.message);
    }
    
    console.error("Error uploading video to Cloudinary:", error);
    return null;
  }
};

// Utility function to check if a file exists in Cloudinary
const checkResourceExists = async (publicId, resourceType = "image") => {
  try {
    const result = await cloudinary.api.resource(publicId, { 
      resource_type: resourceType 
    });
    return !!result;
  } catch (error) {
    return false;
  }
};

export { 
  uploadOnCloudinary, 
  deleteFromCloudinary, 
  uploadVideoOnCloudinary,
  checkResourceExists,
  getPublicIdFromUrl
};
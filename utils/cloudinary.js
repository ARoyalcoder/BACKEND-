import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path"; // ✅ Add this
import dotenv from "dotenv";
dotenv.config({
  quiet: true
});

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadOnCloudinary = async (localFilePath) => {
  try {
    if (!localFilePath) return null;

    // ✅ Normalize the file path
    const resolvedPath = path.resolve(localFilePath);




    const result = await cloudinary.api.ping();
    console.log("✅ Cloudinary connected:", result);



    const response = await cloudinary.uploader.upload(resolvedPath, {
      resource_type: "auto",
    });
    fs.unlinkSync(resolvedPath); // ✅ Delete the local file after upload
    // ✅ Optional cleanup after upload

    return response;

  } catch (error) {
    fs.unlinkSync(localFilePath); // Ensure the local file is deleted on error
    return null;
  }
};

export { uploadOnCloudinary };

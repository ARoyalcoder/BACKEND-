import { Video } from "../models/video.models.js";
import { User } from "../models/user.models.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import mongoose, { isValidObjectId } from "mongoose";
import { v2 as cloudinary } from "cloudinary"


const publishVideo = asyncHandler(async (req, res) => {
    // Get title and description from request body
    // Validate title and description
    // Get video file from request
    // Get thumbnail from request
    // Upload video to cloudinary
    // Upload thumbnail to cloudinary
    // Create video document in database
    // Return response
    const { title, description } = req.body;

    if (!title || !description) {
        throw new ApiError(400, "Title and description are required");
    }

    const videoFileLocalPath = req.files?.videoFile[0]?.path;
    if (!videoFileLocalPath) {
        throw new ApiError(400, "Video file is required");
    }

    const thumbnailLocalPath = req.files?.thumbnail[0]?.path;
    if (!thumbnailLocalPath) {
        throw new ApiError(400, "Thumbnail is required");
    }

    const videoFile = await uploadOnCloudinary(videoFileLocalPath);
    if (!videoFile.url) {
        throw new ApiError(400, "Error while uploading video file");
    }

    const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);
    if (!thumbnail.url) {
        throw new ApiError(400, "Error while uploading thumbnail");
    }

    const video = await Video.create({
        videoFile: videoFile.url,
        thumbnail: thumbnail.url,
        title,
        description,
        duration: videoFile.duration,
        owner: req.user._id
    });

    return res.status(201).json(
        new ApiResponse(201, video, "Video published successfully")
    );
});

const getAllVideos = asyncHandler(async (req, res) => {
    // Algorithm:
    // 1. Get query parameters for pagination and sorting:
    //    - page (default: 1)
    //    - limit (default: 10)
    //    - query (for search/filter)
    //    - sortBy (default: createdAt)
    //    - sortType (default: desc)
    // 2. Build database query:
    //    - Apply search filter if query exists
    //    - Sort results based on sortBy and sortType
    //    - Skip documents based on page number
    //    - Limit number of documents per page
    // 3. Execute query to get:
    //    - Videos matching criteria
    //    - Total count of matching videos
    // 4. Return response with:
    //    - Videos array
    //    - Pagination metadata (currentPage, totalPages)
    //    - Success status


    const { page = 1, limit = 10, query, sortBy = "createdAt", sortType = "desc", userId } = req.query;
    const limitNum = parseInt(limit, 10);
    const pageNum = parseInt(page, 10);
    const skip = (pageNum - 1) * limitNum;
    let filter = {};
    if (query) {
        filter.title = { $regex: query, $options: 1 };
    }
    if (userId) {
        filter.owner = userId;

    }

    let sort = { createdAt: -1 };
    if (sortBy && sortType) {
        sort = { [sortBy]: sortType === "asc" ? 1 : -1 };
    }
    const videos = await Video.find(filter).sort(sort).skip(skip).limit(limitNum).populate("owner", "username fullName avatar");

    const totalVideos = await Video.countDocuments(filter);


    return res.status(200).json(
        new ApiResponse(200, {
            totalVideos,
            currentpage: pageNum,
            totalPages: Math.ceil(totalVideos / limitNum),
            videos,
        })
    )
})

const getVideoSuggestions = asyncHandler(async (req, res) => {


    // Algorithm:
    // 1. Extract query parameter from request, default to empty string if not provided
    // 2. If query is empty after trimming whitespace:
    //    - Return empty array with 200 status
    // 3. Search videos in database where:
    //    - Title matches query using case-insensitive regex pattern
    //    - Limit results to 10 videos
    //    - Only select video ID and title fields
    // 4. Return matched videos in response with 200 status


    const { query = "" } = req.query;

    if (!query.trim()) {
        return res.status(200).json(new ApiResponse(200, [], "No suggestions"));
    }

    const suggestions = await Video.find({
        title: { $regex: query, $options: "i" }
    })
        .limit(10)
        .select("_id title");

    return res.status(200).json(
        new ApiResponse(200, suggestions, "Suggestions fetched")
    );
});

const getVideoById = asyncHandler(async (req, res) => {
    // Algorithm:
    // 1. Get video ID from request parameters
    // 2. Validate if video ID is valid MongoDB ObjectId
    // 3. Find video in database by ID
    //    - Populate owner details (username, fullName, avatar)
    // 4. If video not found:
    //    - Throw 404 error
    // 5. Return video data in response with 200 status

    const { videoId } = req.params;


    if (!videoId || mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Videoid is required");
    }

    const video = await Video.findById(videoId).populate("owner", "username fullName avatar");

    if (!video) {
        throw new ApiError(404, "Video not found ");
    }


    return res.status(200).json(
        new ApiResponse(200, video, "Video fetched successfully "),
    )

});

const deleteVideo = asyncHandler(async (req, res) => {
    // Algorithm:
    // 1. Get video ID from request parameters
    // 2. Validate if video ID is valid MongoDB ObjectId
    // 3. Find video in database by ID
    // 4. If video not found:
    //    - Throw 404 error
    // 5. Check if logged in user is the owner of the video
    //    - If not, throw 403 forbidden error
    // 7. Return success response

    const { videoId } = req.params;

    if (!videoId || mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(404, "video id is required");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    if (video.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "you are not allowed to delete the video");
    }
    await video.deleteOne();

    return res.status(200).json(
        new ApiResponse(200, {}, "Video deleted successfully")
    )
})



const updateVideo = asyncHandler(async (req, res) => {
    // Algorithm:
    // 1. Get video ID from request parameters
    // 2. Get title and description from request body
    // 3. Get thumbnail file from request if provided
    // 4. Validate:
    //    - Video ID is valid MongoDB ObjectId
    //    - At least one field to update is provided
    // 5. Find video in database by ID
    // 6. If video not found:
    //    - Throw 404 error
    // 7. Check if logged in user is the owner of the video
    //    - If not, throw 403 forbidden error
    // 8. If new thumbnail provided:
    //    - Upload to cloudinary
    //    - Update thumbnail URL in video document
    // 9. Update title and description if provided
    // 10. Save updated video document
    // 11. Return updated video in response



    const { videoId } = req.params;
    const { title, description, thumbnail } = req.body;
    const thumbnailFile = req.files?.thumbnail?.[0];

    if (!videoId || !mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "valid video Id required ");
    }

    if (!title || !description || !thumbnailFile) {
        throw new ApiError(400, "title , description and thumbnail are required");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video not found ");
    }

    if (video.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to update this video");
    }


    if (thumbnailFile) {
        if (video.thumbnail) {
            await uploadOnCloudinary.destroy(video.thumbnail);
        }
        const cloudinaryResponse = await uploadOnCloudinary(thumbnailFile.path);
        if (!cloudinaryResponse.url) {
            throw new ApiError(500, "Thumbnail upload failed");
        }
        video.thumbnail = cloudinaryResponse.url;

    }

    if (title) video.title = title;
    if (description) video.description = description;

    await video.save();

    return res.status(200).json(
        new ApiResponse(200, video, "Video updated successfully")
    );

})

const togglePublishStatus = asyncHandler(async (req, res) => {
    // Algorithm:
    // 1. Get video ID from request parameters
    // 2. Validate if video ID is valid MongoDB ObjectId
    // 3. Find video in database by ID
    // 4. If video not found:
    //    - Throw 404 error
    // 5. Check if logged in user is the owner of the video
    //    - If not, throw 403 forbidden error
    // 6. Toggle isPublished status (true -> false or false -> true)
    // 7. Save updated video document
    // 8. Return success response with updated video

    const { videoId } = req.params;

    if (!videoId || !mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Valid video ID is required");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    if (video.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to update this video");
    }

    video.isPublished = !video.isPublished;
    await video.save();

    return res.status(200).json(
        new ApiResponse(200, video, "Video publish status updated successfully")
    );
});

export { publishVideo, getAllVideos, getVideoSuggestions, getVideoById, deleteVideo, updateVideo, togglePublishStatus };



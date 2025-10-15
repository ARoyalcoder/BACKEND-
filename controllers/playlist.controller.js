import mongoose, { isValidObjectId } from "mongoose";
import { Playlist } from "../models/playlists.models.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";


const createPlayList = asyncHandler(async (req, res) => {
    // Algorithm:
    // 1. Get name and description from request body
    // 2. Validate inputs:
    //    - Check if name exists
    //    - Check if description exists
    //    - If either is missing, throw 400 error
    // 3. Create new playlist:
    //    - Set name from input
    //    - Set description from input  
    //    - Set owner to current user ID
    //    - Initialize empty videos array
    // 4. Validate creation:
    //    - Check if playlist was created
    //    - If creation failed, throw 500 error
    // 5. Send response:
    //    - Return 201 status code
    //    - Include created playlist object
    //    - Include success message

    const { name, description } = req.body;
    const { videoId } = req.params;
    if (!name || !description) {
        throw new ApiError(400, "Name and description are required")
    }

    const playlist = await Playlist.create({
        name,
        description,
        owner: req.user._id,
        videos: []
    })

    if (!playlist) {
        throw new ApiError(500, "Failed to create playlist")
    }

    return res.status(201).json(
        new ApiResponse(201, playlist, "Playlist created successfully")
    )
});

const getUserPlaylists = asyncHandler(async (req, res) => {
    // Algorithm:
    // 1. Get user ID from authenticated request
    // 2. Find all playlists where owner matches user ID
    // 3. Validate results:
    //    - Check if playlists were found
    //    - If no playlists found, return empty array
    // 4. Send response:
    //    - Return 200 status code
    //    - Include array of found playlists
    //    - Include success message

    const { userId } = req.params;
    const playlists = await Playlist.find({ owner: userId }).populate("videos");

    if (!playlists) {
        return res.status(200).json(
            new ApiResponse(200, [], "No playlists found")
        )
    }

    return res.status(200).json(
        new ApiResponse(200, playlists, "Playlists fetched successfully")
    )
})

const addVideoToPlaylist = asyncHandler(async(req, res) => {
    // Algorithm:
    // 1. Get playlist ID and video ID from request params
    // 2. Validate inputs:
    //    - Check if playlist ID is valid MongoDB ObjectId
    //    - Check if video ID is valid MongoDB ObjectId
    // 3. Find playlist and check ownership:
    //    - Find playlist by ID
    //    - If playlist not found, throw 404 error
    //    - Check if current user owns playlist
    //    - If not owner, throw 403 error
    // 4. Check if video already exists in playlist:
    //    - If video already in playlist, throw 400 error
    // 5. Add video to playlist:
    //    - Push video ID to playlist videos array
    //    - Save updated playlist
    // 6. Validate update:
    //    - Check if playlist was updated successfully
    //    - If update failed, throw 500 error
    // 7. Send response:
    //    - Return 200 status code
    //    - Include updated playlist object
    //    - Include success message

    const {playlistId, videoId} = req.params;
    
    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const playlist = await Playlist.findById(playlistId);
    
    if (!playlist) {
        throw new ApiError(404, "Playlist not found");
    }

    if (playlist.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "Unauthorized - You don't own this playlist");
    }

    if (playlist.videos.includes(videoId)) {
        throw new ApiError(400, "Video already exists in playlist")
    }

    playlist.videos.push(videoId);
    const updatedPlaylist = await playlist.save();

    if (!updatedPlaylist) {
        throw new ApiError(500, "Failed to add video to playlist")
    }

    return res.status(200).json(
        new ApiResponse(200, updatedPlaylist, "Video added to playlist successfully")
    )
})
 
export { createPlayList , getUserPlaylists}; 

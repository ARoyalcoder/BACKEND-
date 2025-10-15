import { User } from "../models/user.models.js";
import asyncHandler from "../utils/asyncHandler.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import ApiError from "../utils/apiError.js";
import ApiResponse from "../utils/apiResponse.js";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";

const generateAccessAndRefreshTokens = async function (userId) {
    try {
        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(400, "User not found ");
        }
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save();
        return { accessToken, refreshToken };
    } catch (error) {
        throw new ApiError(500, "something went wrong while generating tokens");
    }
}

const registerUser = asyncHandler(async (req, res) => {
    // Extract user data from request body
    // validation not empty 
    // check if user already exists 
    // check for image and avtar image 
    // upload them to cloudinary 
    // create user object  - create user in database 
    // remove password and refresh token from user object 
    // check for user object 
    // return response 

    const { username, email, password, fullName } = req.body;


    if (
        [fullName, email, username, password].some((field) => field?.trim() === "")
    ) {
        throw new ApiError(400, "All fields are required while registering a user");
    }

    const exitsUser = await User.findOne({
        $or: [{ username }, { email }]
    })


    if (exitsUser) {
        throw new ApiError(400, "User already exists with this username or email ");
    }

    const avatarLocalPath = req.files?.avatar[0]?.path;
    //const coverImageLocalPath = req.files?.coverImage[0]?.path;

    let coverImageLocalPath;


    if (req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0) {
        coverImageLocalPath = req.files.coverImage[0].path
    }

    console.log(req.files);
    if (!avatarLocalPath) {
        throw new ApiError(400, "avatar image is required ");
    }



    const avatar = await uploadOnCloudinary(avatarLocalPath);


    const coverImage = coverImageLocalPath ? await uploadOnCloudinary(coverImageLocalPath, "coverImage") : null;



    if (!avatar) {
        throw new ApiError(400, "avtar image is not uploaded to cloudinary ");
    }

    const user = await User.create({
        username,
        email,
        fullName,
        avatar: avatar.url,
        coverImage: coverImage?.url || "",
        password,
        username: username.toLowerCase(),
    })

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);

    const createdUser = await User.findById(user._id).select("-password -refreshToken");
    if (!createdUser) {
        throw new ApiError(400, "User is not created in database ");
    }


    const options = {
        httpOnly: true,
        secure: true,
    }

    res
        .cookie("refreshToken", refreshToken, options)
        .cookie("accessToken", accessToken, options)
        .json(
            new ApiResponse(
                200,
                {
                    createdUser, accessToken, refreshToken
                },
                "User Register successfully"
            )
        )
})


const loginUser = asyncHandler(async (req, res) => {
    // take email and username from request body 
    // check if user exits with email or username 
    // if not throw error 
    // find the user by email or username
    // if user not found throw error
    // check the password is correct or not 
    // generate access and refresh token 
    // send cookie 



    console.log(req.body);
    const { username, email, password } = req.body;

    if (username?.trim() === "" && email?.trim() === "") {
        throw new ApiError(400, "username or email is required to login");
    }

    const user = await User.findOne({
        $or: [{ username }, { email }],
    })

    if (!user) {
        throw new ApiError(400, "User not found with this username or email");
    }

    const isPasswordCorrect = await user.isPasswordCorrect(password);


    if (!isPasswordCorrect) {
        throw new ApiError(400, "Password is incorrect ");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

    const options = {
        httpOnly: true,
        secure: true,
    }

    res
        .cookie("refreshToken", refreshToken, options)
        .cookie("accessToken", accessToken, options)
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser, accessToken, refreshToken
                },
                "User logged in successfully"
            )
        )

});


const logoutUser = asyncHandler(async (req, res) => {
    //take user id from request 
    //find the user by id 
    //if user not found throw error 
    //remove the refresh token from user 
    // if user not found throw error 
    // send response with success message 

    User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: "",
            }
        },
        {
            new: true,
        }
    )
    const options = {
        httpOnly: true,
        secure: true,
    }
    res.status(200)
        .clearCookie("refreshToken", options)
        .clearCookie("accessToken", options)
        .json(new ApiResponse(200, {}, "User logged out successfully"));


})


const refreshAccessToken = asyncHandler(async (req, res) => {
    try {


        // take refresh token from request cookie and req.body 
        // if refresh token is not present throw error
        // verify the refresh token
        // find the user by id from refresh token
        // if user not found throw error
        // incoming refresh token should match with user refresh token 
        // if not throw error
        // generate new access token and refresh token 
        // send response with new access token and refresh token
        // set cookies with new access token and refresh token



        const incommingRefreshToken = req.cookies?.refreshToken || req.body.refreshToken;
        if (!incommingRefreshToken) {
            throw new ApiError(401, "Refresh token is required to refresh access token");
        }

        const decoded = jwt.verify(incommingRefreshToken, process.env.JWT_REFRESH_SECRET);

        const user = await User.findById(decoded?._id).select("-password");
        if (!user) {
            throw new ApiError(401, "User not found with this refresh token");
        }
        if (user.refreshToken !== incommingRefreshToken) {
            throw new ApiError(401, "Refresh token is not valid");
        }
        const options = {
            httpOnly: true,
            secure: true,
        }

        const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);
        res.status(200)
            .cookie("refreshToken", refreshToken, options)
            .cookie("accessToken", accessToken, options)
            .json(
                new ApiResponse(
                    200,
                    {
                        accessToken,
                        refreshToken
                    },
                    "Access token refreshed successfully"
                )
            )
    } catch (error) {
        console.error("Refresh error:", error); // 🔥 log the actual error
        throw new ApiError(500, "Something went wrong while refreshing access token");
    }

})

const changeCurrentPassword = asyncHandler(async (req, res) => {
    try {
        // take user old password and new password from request body 
        // token is already used in user routes 
        // check if user is logged in or not by using token 
        // if user is not logged in throw error
        // check old password is correct or not 
        // if not throw error 
        // change user password with new password 
        // send response with success message 

        const { oldPassword, newPassword } = req.body;
        console.log("Change password request body:", req.body);
        const userId = req.user?._id;

        const user = await User.findById(userId);

        if (!user) {
            throw new ApiError(401, "User not found ");
        }
        const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
        if (!isPasswordCorrect) {
            throw new ApiError(400, "Old password is incorrect");
        }

        user.password = newPassword;
        await user.save({ validateBeforeSave: false });

        return res.status(200).json(
            new ApiResponse(200, {}, "Password changed successfully")
        )
    } catch (error) {
        console.error("Change password error:", error); // 🔥 log the actual erro
        throw new ApiError(500, "Something went wrong while changing password");
    }

})


const getCurrentUser = asyncHandler(async (req, res) => {
    // take user id from token 
    // send the user data in response

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    user: req.user
                },
                "Current user fetched successfully"
            )
        )
})

const updateAccountDetails = asyncHandler(async (req, res) => {
    try {
        // Step 1: Extract fields from request body
        // Step 2: Validate at least one field exists
        // Step 3: Prepare updateData object
        // Step 4: Check for duplicate email if email is being updated
        // Step 5: Add fullName and username to updateData if provided
        // Step 6: Update user in DB
        // Step 7: Check if user exists
        // Step 8: Send response
        // Step 9: Handle error


        const { email, username, fullName } = req.body;

        if (!email && !username && !fullName) {
            throw new ApiError(400, "At least one field (email, username, fullName) must be provided");
        }

        const updateData = {};

        if (email) {
            const exitsUser = await User.findOne({ email });
            if (exitsUser && exitsUser._id.toString() !== req.user._id.toString()) {
                throw new ApiError(400, "Email is already in use by another account");
            }
            updateData.email = email;
        }

        if (fullName) updateData.fullName = fullName;
        if (username) updateData.username = username;

        const user = await User.findByIdAndUpdate(
            req.user?._id,
            { $set: updateData },
            { new: true }
        ).select("-password");

        if (!user) {
            throw new ApiError(404, "User not found");
        }

        return res.status(200)
            .json(new ApiResponse(200, user, "Account details updated successfully"));
    } catch (error) {
        console.error("Update details error:", error);
        throw new ApiError(500, "Something went wrong while updating account details");
    }
});

const updateUserAvatar = asyncHandler(async (req, res) => {
    try {
        // 1. Get avatar file path from multer
        // 2. Get user from token
        // 3. Delete previous avatar from Cloudinary (if exists)
        // Extract public_id from the Cloudinary URL
        // 4. Upload new avatar
        // 5. Update user with new avatar URL
        // 6. Send response


        const avatarLocalPath = req.file?.path;
        console.log("Received avatar file:", avatarLocalPath);

        if (!avatarLocalPath) {
            throw new ApiError(400, "Avatar file is missing");
        }

        const userId = req.user?._id;
        let user = await User.findById(userId);

        if (!user) {
            throw new ApiError(400, "User not found");
        }

        if (user.avatar) {
            const publicId = user.avatar.split("/").pop().split(".")[0];
            await cloudinary.uploader.destroy(publicId); // 🛠 correct way to delete
            user.avatar = undefined;
            await user.save({ validateBeforeSave: false });
        }
        const avatar = await uploadOnCloudinary(avatarLocalPath);
        if (!avatar?.url) {
            throw new ApiError(400, "Error while uploading avatar to Cloudinary");
        }

        user = await User.findByIdAndUpdate(
            userId, // ❗ FIXED: this was wrongly written as `req.user?.url`
            { $set: { avatar: avatar.url } },
            { new: true }
        ).select("-password -refreshToken");

        return res.status(200).json(
            new ApiResponse(200, user, "Avatar image updated successfully")
        );

    } catch (error) {
        console.error("Avatar update error:", error);
        throw new ApiError(500, "Failed to update avatar image");
    }
});

const updateCoverImage = asyncHandler(async (req, res) => {
    try {
        // get cover image path from req.file.path 
        // check  coverimage path if not throw error 
        // get userid by using  token 
        // find user by userid on database 
        // check user is null show error 
        // check if user coverimage already upload on database and cloudinary then delete cover image from cloudinary or database 
        // if not present direct upload on cloudinary 
        // and store cloudinary  response URL on any constant 
        // check clousinary response is not null 
        // if null show api error 
        // update coverimage link on database by using method findbyidandupdate , set with new , and use select to remove the password and refreshtoken 
        // send response 



        const coverImageLocalPath = req.file?.path;
        if (!coverImageLocalPath) {
            throw new ApiError(400, "Cover Image file is missing ");
        }

        const userId = req.user?._id;
        let user = await User.findById(userId);

        if (!user) {
            throw new ApiError(400, "User not found ");
        }

        if (user.coverImage) {
            const publicId = user.coverImage.split("/").pop().split(".")[0];
            await cloudinary.uploader.destroy(publicId); // 🛠 correct way to delete
            user.coverImage = undefined;
            await user.save({ validateBeforeSave: false });
            console.log("successfull deleted ")
        }

        const coverImage = await uploadOnCloudinary(coverImageLocalPath);
        if (!coverImage?.url) {
            throw new ApiError(400, "Error occured while uploading cover Image on clodinary ")
        }

        user = await User.findByIdAndUpdate(
            userId,
            {
                $set: {
                    coverImage: coverImage.url,
                },
            },
            { new: true }
        ).select("-password -refreshToken");

        return res.status(200).json(
            new ApiResponse(200, user, "Cover Image updated Successfully ")
        )
    } catch (error) {
        console.log(error);
        throw new ApiError(500, "Failed to uploading cover image ");
    }

})

const getUserChannelProfile = asyncHandler(async (req, res) => {

    try {


        /**
     * Pipeline steps for getUserChannelProfile:
     * 1. Extract and validate username from request params
     * 2. Use aggregation pipeline to:
     *    - Find user by lowercase username
     *    - Get subscriber data via $lookup
     *    - Get subscribed channels via $lookup
     *    - Calculate metrics like:
     *      - Total subscriber count
     *      - Total subscribed channels
     *      - Current user subscription status
     *    - Project relevant user fields
     * 3. Handle case when channel not found
     * 4. Return channel data in API response
     * 
     * Key aggregation stages:
     * - $match: Filter by username
     * - $lookup: Join with subscriptions collection
     * - $addFields: Compute subscriber metrics
     * - $project: Shape final output
     */


        const { username } = req.params;
        console.log("Username:", username)
        if (!username?.trim()) {
            throw new ApiError(404, "Username is missing");
        }

        const channel = await User.aggregate([
            {
                $match: {
                    username: username.toLowerCase()
                }
            },

            {
                $lookup: {
                    from: "subscriptions",
                    localField: "_id",           // current user _id
                    foreignField: "channel",     // in subscriptions collection
                    as: "subscribers"            // resulting array field
                }
            },

            {
                $lookup: {
                    from: "subscriptions",
                    localField: "_id",           // current user _id
                    foreignField: "subscriber",  // in subscriptions collection
                    as: "SubscribedTo"           // resulting array field
                }
            },

            {
                $addFields: {
                    subscribersCount: {
                        $size: "$subscribers"
                    },

                    channelSubscribedToCount: {
                        $size: "$SubscribedTo"
                    },

                    isSubscribed: {
                        $cond: {
                            if: {
                                $in: [
                                    req.user?._id,
                                    {
                                        $map: {
                                            input: "$subscribers",
                                            as: "sub",
                                            in: "$$sub.subscriber"
                                        }
                                    }
                                ]
                            },
                            then: true,
                            else: false
                        }
                    }
                }
            },

            {
                $project: {
                    fullName: 1,
                    username: 1,
                    email: 1,
                    avatar: 1,
                    coverImage: 1,
                    subscribersCount: 1,
                    channelSubscribedToCount: 1,
                    isSubscribed: 1
                }
            }
        ]);
        console.log(channel);
        if (!channel?.length) {
            throw new ApiError(404, "Channel does not exist");
        }
        return res.status(200).json(
            new ApiResponse(200, channel[0], "User Channel fetched successfully")
        );
    } catch (error) {
        console.log(error);
        throw new ApiError(500, "Error while fetching user channel");
    }
});

const getWatchHistory = asyncHandler(async (req, res) => {
    // Schema overview:
    // User Schema:
    //   - _id: ObjectId
    //   - watchHistory: [ObjectId] (references Video schema)
    //   - other user fields...

    // Video Schema:
    //   - _id: ObjectId  
    //   - owner: ObjectId (references User schema)
    //   - title, description etc

    // Algorithm implementation:
    // 1. Get authenticated user's ID from req.user._id
    // 2. Use aggregation pipeline to fetch watch history with owner details

    // 1. Get authenticated user's ID from req.user._id
    // 2. Use aggregation pipeline to fetch watch history with owner details
    // 3. Return watch history in response
    // 

    const userId = req.user._id;
    const user = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(req.user._id),
            }
        },
        {
            $lookup: {
                from: "videos", 
                localField: "watchHistory", 
                foreignField: "_id", 
                as: "watchHistory",
                pipeline: [
                    {
                        $lookup: {
                            from: "users", 
                            localField: "owner", 
                            foreignField: "_id", 
                            as: "owner",
                            pipeline: [{
                                $project: {
                                    fullName: 1,
                                    username: 1,
                                    avatar: 1,
                                }
                            }]
                        }
                    },
                    {
                        $addFields: {
                            owner: {
                                $first: "$owner"
                            }
                        }
                    }
                ]
            }
        }
    ]);

    console.log(user);

    return res.status(200)
        .json(new ApiResponse(200, user[0].watchHistory, "Watch history fetched successfully"));
})


export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateCoverImage,
    getUserChannelProfile,
    getWatchHistory
};
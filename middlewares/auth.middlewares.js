import asyncHandler from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.models.js";
import dotenv from "dotenv";
import ApiError from "../utils/apiError.js";
dotenv.config();


const verifyJWT = asyncHandler(async (req, res, next) => {
    try {
        // extract token from header or cookie
        // if token is not present throw error 
        // verify the token 
        // find the user by id from token 
        // if user not found throw error 
        // make a new request with user data 

        const token = req.cookies?.accessToken || req.headers.authorization?.replace("Bearer ", "").trim()
            ;

        if (!token) {
            throw new ApiError(401, "Access token is required to access this resource");
        }

        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

        const user = await User.findById(decoded?._id).select("-password -refreshToken");

        if (!user) {
            throw new ApiError(401, "User not found with this access token");
        }
        req.user = user;
        next();
    } catch (error) {
        throw new ApiError(401, "Invalid access token");
    }

})

export { verifyJWT };
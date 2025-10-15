import { Router } from "express";


// // // // // // // // // // // // // //Importing user controllers


import {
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
} from "../controllers/user.controller.js";

// // // // // // // // // // // // // // // // //Importing middlewares



import { verifyJWT } from "../middlewares/auth.middlewares.js";
import { upload } from "../middlewares/multer.middlewares.js";



const router = Router();

// registering routes for user operations
router.route("/register").post(upload.fields([{ name: "avatar", maxCount: 1 }, { name: "coverImage", maxCount: 1 }]), registerUser);

// login, logout, and refresh token routes
router.route("/login").post(upload.none(), loginUser);
router.route("/logout").post(verifyJWT, logoutUser);
router.route("/refresh_token").post(refreshAccessToken);
router.route("/change_password").post(verifyJWT, upload.none(), changeCurrentPassword);


router.route("/current_user").get(verifyJWT, getCurrentUser);

router.route("/update_details").post(verifyJWT, upload.none(), updateAccountDetails);
router.route("/avatar").post(verifyJWT, upload.single("avatar"), updateUserAvatar);
router.route("/cover_image").post(verifyJWT, upload.single("coverImage"), updateCoverImage);
router.route("/c/:username").get(verifyJWT , getUserChannelProfile);
router.route("/history").get(verifyJWT , getWatchHistory);


export default router; 
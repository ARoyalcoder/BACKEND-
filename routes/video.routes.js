import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middlewares.js";
import { upload } from "../middlewares/multer.middlewares.js"
import {
    publishVideo,
    getAllVideos,
    getVideoSuggestions,
    getVideoById,
    deleteVideo,
    updateVideo,
    togglePublishStatus
} from "../controllers/video.controller.js";


const router = Router();

router.use(verifyJWT);
// Route: GET /api/v1/videos/
// Description: Get all videos
// No input fields required

// Route: POST /api/v1/videos/
// Description: Upload a new video
// Required fields in form-data:
// - videoFile: Video file (mp4, mov etc) - max 1 file
// - thumbnail: Image file (jpg, png etc) - max 1 file
router.route("/").get(getAllVideos).post(upload.fields([{ name: "videoFile", maxCount: 1 }, { name: "thumbnail", maxCount: 1 }]))

router.route("/:videoId").get(getVideoById).delete(deleteVideo).patch(upload.single("thumbnail", updateVideo))

router.route("/toggle/publish/:videoId").patch(togglePublishStatus);



export default router; 
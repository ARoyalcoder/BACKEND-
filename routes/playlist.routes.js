import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middlewares";
import { createPlayList } from "../controllers/playlist.controller";
const router = Router();
router.use(verifyJWT);

router.route("/").post(createPlayList);
router
    .route("/:playlistId")
    .get(getPlaylistById)
    .patch(updatePlaylist)
    .delete(deletePlaylist);


router.route("/add/:videoId/:playlistId").patch(addVideoToPlaylist)
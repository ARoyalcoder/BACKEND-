import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middlewares.js";
import { getSubscribedChannel, getUserChannelSubscriber, toggleSubscription } from "../controllers/subscription.controller.js";

const router = Router();


router.route("/c/:channelId").get(verifyJWT, getSubscribedChannel).post(verifyJWT, toggleSubscription);

router.route("/u/:subscriberId").get(verifyJWT, getUserChannelSubscriber);


export default router; 
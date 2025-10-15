import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/apiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Subscription } from "../models/subcriptions.models.js";
import mongoose from "mongoose";

const getUserChannelSubscriber = asyncHandler(async (req, res) => {
    // Algorithm for getUserChannelSubscriber:
    // 1. Get channelId from request parameters
    // 2. Validate channelId exists, throw error if missing
    // 3. Find all subscriptions for this channel using Subscription model
    // 4. Populate subscriber details (username, fullname, avatar) for each subscription
    // 5. Extract just the subscriber objects from subscriptions using map
    // 6. Return response with:
    //    - Total number of subscribers
    //    - Array of subscriber details
    //    - Success message
    const { channelId } = req.params;
    if (!channelId) {
        throw new ApiError(400, "Channel id is required");
    }
    const subscription = await Subscription.find({ channel: channelId })
        .populate("subscriber", "username fullname avatar")
        .exec();

    const subscribers = subscription.map(sub => sub.subscriber);

    return res.status(200).json(
        new ApiResponse(200, {
            totalSubscriber: subscribers.length,
            subscribers,
        },
            "Subscriber fetched Successfully"
        )
    )
})



const toggleSubscription = asyncHandler(async (req, res) => {
    // Algorithm for toggleSubscription:
    // 1. Get channelId from request parameters
    // 2. Validate channelId exists, throw error if missing
    // 3. Get userId from authenticated user
    // 4. Check if subscription already exists for this user-channel pair
    // 5. If subscription exists:
    //    - Delete the subscription
    //    - Return success response for unsubscribe
    // 6. If no subscription exists:
    //    - Create new subscription with userId and channelId
    //    - Return success response for subscribe
    const { channelId } = req.params;
    if (!channelId) {
        throw new ApiError(400, "Channel id is required");
    }
    const userId = req.user?._id;

    const existingSubscription = await Subscription.findOne({
        subscriber: userId,
        channel: channelId,
    })

    if (existingSubscription) {
        await Subscription.deleteOne({ _id: existingSubscription._id });
        return res.status(200).json(
            new ApiResponse(200, null, "Unsubscribed channel successfully")
        )
    }

    const newSubscription = await Subscription.create({
        subscriber: userId,
        channel: channelId,
    })

    return res.status(201).json(
        new ApiResponse(201, newSubscription, "Subscribed to channel successfully")
    );
});

const getSubscribedChannel = asyncHandler(async (req, res) => {
    // 1. Get subscriberId from request parameters
    // 2. Validate subscriberId exists, throw error if missing
    // 3. Find all subscriptions for this subscriber using Subscription model
    // 4. Populate channel details (username, fullName, avatar) for each subscription
    // 5. Extract just the channel objects from subscriptions using map
    // 6. Return response with:
    //    - Array of subscribed channel details
    //    - Success message

    const subscriberId = req.params;
    if (!subscriberId) {
        throw new ApiError(400, "SubscriberId is required ");
    }
    const subscription = await Subscription.find({ subscriber: subscriberId })
        .populate("channel", "username fullName avatar").exec();

    const subscribedChannel = subscription.map((sub) => sub.channel)

    return res.status(200).json(
        new ApiResponse(200, subscribedChannel, "subscribed channels fetched successfully ")
    )
})


export {
    getUserChannelSubscriber,
    getSubscribedChannel,
    toggleSubscription,
}
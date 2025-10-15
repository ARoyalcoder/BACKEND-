import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    creadentials: true, // Allow credentials to be sent
}))


app.use(express.json({ limit: "16kb" }))
app.use(express.urlencoded({ extended: true, limit: "16kb" }))
app.use(cookieParser());



// import all routes 
import userRouter from "./routes/users.routes.js";
import subscriptionRouter from "./routes/subscription.routes.js"
import videoRoute from "./routes/video.routes.js"



// declare all routes 
app.use("/api/v1/users", userRouter);
app.use("/api/v1/subscription", subscriptionRouter);
app.use("/api/v1/videos" , videoRoute)







export { app };
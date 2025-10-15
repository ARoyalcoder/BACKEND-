import dotenv from "dotenv";
import {app} from "./app.js";
import connectDB from "./db/connectDB.js";

dotenv.config({
    path: "./.env",
    quiet: true
});


connectDB()
    .then(() => {
        app.listen(process.env.PORT || 5000, () => {
            console.log(`Server is running on port http://localhost:${process.env.PORT}`);
        })
    })
    .catch((error) => {
        console.log("MONGO DB CONNECTION FAILED ", error);
    })

import mongoose from 'mongoose';
import {DB_NAME} from '../constant.js';

const connectDB = async () => {
    try {
        const connect = await mongoose.connect(`${process.env.MONGO_URI}/${DB_NAME}`);
        console.log(`\n MongoDB connected !! DB HOST: ${connect.connection.host}`);
    }
    catch(error){
        console.log("MONGO_DB CONNNECTION FIALED !!", error);
        process.exit(1); // Exit the process with failure   
    }
}

export  default connectDB;
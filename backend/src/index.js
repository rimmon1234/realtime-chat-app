import express from "express";
import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";
import groupRoutes from "./routes/group.route.js";
import dotenv from "dotenv";
import { connectDB } from "./lib/db.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import {app,server} from "./lib/socket.js"
import path from "path";

app.use(express.json({limit:"10mb"}));
app.use(express.urlencoded({extended:true,limit:"10mb"}));   
app.use(cookieParser());
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}
));

dotenv.config();
const PORT = process.env.PORT;
const _dirname = path.resolve();

app.use("/api/auth",authRoutes);
app.use("/api/messages",messageRoutes);
app.use("/api/groups",groupRoutes);

if (process.env.NODE_ENV === "production") {
    app.use(express.static(path.join(_dirname, "../frontend/dist")));

    app.use((req, res) => {
        res.sendFile(path.join(_dirname, "../frontend/dist/index.html"));
    });
}

server.listen(PORT,()=>{
    console.log("App is listening on port 5001");
    connectDB();
});
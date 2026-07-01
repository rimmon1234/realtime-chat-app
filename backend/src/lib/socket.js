import {Server} from "socket.io";
import http from "http";
import express from "express";

const app = express();
const server = http.createServer(app);

const io = new Server(server,{
    cors:{
        origin:["http://localhost:5173"]
    }
});

const userSocketMap = {}; // userId -> connectionCount

export function getReceiverSocketId(userId){
    return userSocketMap[userId] > 0 ? userId : null;
}

io.on("connection",(socket)=>{
    console.log("A user connected",socket.id);
    const userId = socket.handshake.query.userId;
    if(userId) {
        socket.join(userId);
        userSocketMap[userId] = (userSocketMap[userId] || 0) + 1;
    }
    io.emit("getOnlineUsers",Object.keys(userSocketMap));
    socket.on("disconnect",()=>{
        console.log("A user disconnected",socket.id);
        if(userId) {
            userSocketMap[userId] = (userSocketMap[userId] || 1) - 1;
            if (userSocketMap[userId] <= 0) {
                delete userSocketMap[userId];
            }
        }
        io.emit("getOnlineUsers",Object.keys(userSocketMap));
    });
});

export {app,io,server}
import cloudinary from "../lib/cloudinary.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import Group from "../models/group.model.js";
import { getReceiverSocketId, io } from "../lib/socket.js";
export const getUsersForSidebar=async (req,res)=>{
    try {
        const loggedInUserId = req.user._id;
        const filteredUsers = await User.find({_id:{$ne:loggedInUserId}}).select("-password");
        res.status(200).json(filteredUsers);
    } catch (error) {
        console.log("Error in getUserForSidebar:",error);
        res.status(500).json({message:"Internal server error"});
    }
};

export const getMessages = async (req,res)=>{
    try {
        const {id:userToChatId}= req.params;
        const myId = req.user._id;
        const messages = await Message.find({
            $or:[
                {senderId:myId,receiverId:userToChatId},
                {senderId:userToChatId,receiverId:myId}
            ]
        });
        res.status(200).json(messages);
    } catch (error) {
        console.log("Error from getMessages:",error);
        res.status(500).json({message:"Internal Server error"});
    }
};

export const sendMessage = async (req,res)=>{
    try {
        const {text,image}= req.body;
        const {id:receiverId}=req.params;
        const senderId = req.user._id;
        let imageUrl;
        if(image){
            const uploadResponse = await cloudinary.uploader.upload(image);
            imageUrl = uploadResponse.secure_url;
        }
        const newMessage = new Message({
            senderId:senderId,
            receiverId:receiverId,
            image:imageUrl,
            text:text
        });
        await newMessage.save();
        const receiverSocketId = getReceiverSocketId(receiverId);
        if(receiverSocketId){
            io.to(receiverSocketId).emit("newMessage",newMessage);
        }
        res.status(201).json(newMessage);
    } catch (error) {
        console.log("Error ar sendMessage:",error);
        res.status(500).json({message:"Internal server error"});
    }
};

export const getGroupMessages = async (req, res) => {
    try {
        const { groupId } = req.params;
        const myId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        const isMember = group.members.some(member => member.toString() === myId.toString());
        if (!isMember) {
            return res.status(403).json({ message: "You are not a member of this group" });
        }

        const messages = await Message.find({ groupId })
            .populate("senderId", "fullName profilePics email");

        res.status(200).json(messages);
    } catch (error) {
        console.log("Error in getGroupMessages:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const sendGroupMessage = async (req, res) => {
    try {
        const { text, image } = req.body;
        const { groupId } = req.params;
        const senderId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        const isMember = group.members.some(member => member.toString() === senderId.toString());
        if (!isMember) {
            return res.status(403).json({ message: "You are not a member of this group" });
        }

        let imageUrl;
        if (image) {
            const uploadResponse = await cloudinary.uploader.upload(image);
            imageUrl = uploadResponse.secure_url;
        }

        const newMessage = new Message({
            senderId,
            groupId,
            image: imageUrl,
            text
        });

        await newMessage.save();

        const populatedMessage = await newMessage.populate("senderId", "fullName profilePics email");

        // Broadcast to other members
        group.members.forEach(memberId => {
            if (memberId.toString() !== senderId.toString()) {
                const socketId = getReceiverSocketId(memberId.toString());
                if (socketId) {
                    io.to(socketId).emit("newGroupMessage", populatedMessage);
                }
            }
        });

        res.status(201).json(populatedMessage);
    } catch (error) {
        console.log("Error in sendGroupMessage:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
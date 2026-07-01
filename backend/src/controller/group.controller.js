import Group from "../models/group.model.js";
import User from "../models/user.model.js";
import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

// Helper to notify group members about updates
const notifyGroupUpdate = async (group, eventType = "groupUpdated") => {
    try {
        const populated = await Group.findById(group._id)
            .populate("members", "fullName profilePics email")
            .populate("admins", "fullName profilePics email")
            .populate("creator", "fullName profilePics email");

        group.members.forEach(memberId => {
            const socketId = getReceiverSocketId(memberId.toString());
            if (socketId) {
                io.to(socketId).emit(eventType, populated);
            }
        });
        return populated;
    } catch (error) {
        console.error("Failed to send group update notification:", error);
    }
};

export const createGroup = async (req, res) => {
    try {
        const { name, description, groupIcon, members = [] } = req.body;
        const myId = req.user._id;

        if (!name) {
            return res.status(400).json({ message: "Group name is required" });
        }

        if (!members || !Array.isArray(members) || members.length < 2) {
            return res.status(400).json({ message: "Please select at least 2 members to create a group" });
        }

        let imageUrl = "";
        if (groupIcon) {
            const uploadResponse = await cloudinary.uploader.upload(groupIcon);
            imageUrl = uploadResponse.secure_url;
        }

        // Add creator to members if not already included
        const uniqueMembers = Array.from(new Set([myId.toString(), ...members.map(m => m.toString())]));

        const newGroup = new Group({
            name,
            description: description || "",
            groupIcon: imageUrl,
            creator: myId,
            admins: [myId],
            members: uniqueMembers
        });

        await newGroup.save();

        const populatedGroup = await notifyGroupUpdate(newGroup, "groupCreated");

        res.status(201).json(populatedGroup);
    } catch (error) {
        console.log("Error in createGroup controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getGroups = async (req, res) => {
    try {
        const myId = req.user._id;
        const groups = await Group.find({ members: myId })
            .populate("members", "fullName profilePics email")
            .populate("admins", "fullName profilePics email")
            .populate("creator", "fullName profilePics email")
            .sort({ updatedAt: -1 });

        res.status(200).json(groups);
    } catch (error) {
        console.log("Error in getGroups controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getGroupDetails = async (req, res) => {
    try {
        const { id: groupId } = req.params;
        const myId = req.user._id;

        const group = await Group.findById(groupId)
            .populate("members", "fullName profilePics email")
            .populate("admins", "fullName profilePics email")
            .populate("creator", "fullName profilePics email");

        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Make sure user is a member
        const isMember = group.members.some(member => member._id.toString() === myId.toString());
        if (!isMember) {
            return res.status(403).json({ message: "Access denied. You are not a member of this group." });
        }

        res.status(200).json(group);
    } catch (error) {
        console.log("Error in getGroupDetails controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const updateGroup = async (req, res) => {
    try {
        const { id: groupId } = req.params;
        const { name, description, groupIcon } = req.body;
        const myId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Verify if user is an admin
        const isAdmin = group.admins.includes(myId);
        if (!isAdmin) {
            return res.status(403).json({ message: "Only admins can edit group info" });
        }

        if (name) group.name = name;
        if (description !== undefined) group.description = description;

        if (groupIcon) {
            const uploadResponse = await cloudinary.uploader.upload(groupIcon);
            group.groupIcon = uploadResponse.secure_url;
        }

        await group.save();

        const updatedGroup = await notifyGroupUpdate(group);

        res.status(200).json(updatedGroup);
    } catch (error) {
        console.log("Error in updateGroup controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const addMembers = async (req, res) => {
    try {
        const { id: groupId } = req.params;
        const { userIds } = req.body; // Array of user IDs
        const myId = req.user._id;

        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return res.status(400).json({ message: "User IDs are required" });
        }

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Verify admin permissions
        const isAdmin = group.admins.includes(myId);
        if (!isAdmin) {
            return res.status(403).json({ message: "Only admins can add members" });
        }

        // Add users that are not already members
        userIds.forEach(userId => {
            if (!group.members.includes(userId)) {
                group.members.push(userId);
            }
        });

        await group.save();

        const updatedGroup = await notifyGroupUpdate(group);

        res.status(200).json(updatedGroup);
    } catch (error) {
        console.log("Error in addMembers controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const removeMember = async (req, res) => {
    try {
        const { id: groupId, userId } = req.params;
        const myId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Verify admin permissions
        const isAdmin = group.admins.includes(myId);
        if (!isAdmin) {
            return res.status(403).json({ message: "Only admins can remove members" });
        }

        // Prevent removing the creator
        if (group.creator.toString() === userId) {
            return res.status(400).json({ message: "Cannot remove the group creator" });
        }

        // Filter out the user
        group.members = group.members.filter(m => m.toString() !== userId);
        group.admins = group.admins.filter(a => a.toString() !== userId);

        await group.save();

        // Notify the removed member before notifying other remaining members
        const socketId = getReceiverSocketId(userId);
        if (socketId) {
            io.to(socketId).emit("groupRemoved", { groupId });
        }

        const updatedGroup = await notifyGroupUpdate(group);

        res.status(200).json(updatedGroup);
    } catch (error) {
        console.log("Error in removeMember controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const promoteAdmin = async (req, res) => {
    try {
        const { id: groupId, userId } = req.params;
        const myId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Verify admin permissions
        const isAdmin = group.admins.includes(myId);
        if (!isAdmin) {
            return res.status(403).json({ message: "Only admins can manage roles" });
        }

        // Ensure user is already a member
        if (!group.members.includes(userId)) {
            return res.status(400).json({ message: "User is not a member of this group" });
        }

        // Add to admins
        if (!group.admins.includes(userId)) {
            group.admins.push(userId);
        }

        await group.save();

        const updatedGroup = await notifyGroupUpdate(group);

        res.status(200).json(updatedGroup);
    } catch (error) {
        console.log("Error in promoteAdmin controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const demoteAdmin = async (req, res) => {
    try {
        const { id: groupId, userId } = req.params;
        const myId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Verify admin permissions
        const isAdmin = group.admins.includes(myId);
        if (!isAdmin) {
            return res.status(403).json({ message: "Only admins can manage roles" });
        }

        // Cannot demote group creator
        if (group.creator.toString() === userId) {
            return res.status(400).json({ message: "Cannot demote the group creator" });
        }

        // Remove from admins
        group.admins = group.admins.filter(a => a.toString() !== userId);

        await group.save();

        const updatedGroup = await notifyGroupUpdate(group);

        res.status(200).json(updatedGroup);
    } catch (error) {
        console.log("Error in demoteAdmin controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const leaveGroup = async (req, res) => {
    try {
        const { id: groupId } = req.params;
        const myId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Ensure user is a member
        const isMember = group.members.includes(myId);
        if (!isMember) {
            return res.status(400).json({ message: "You are not a member of this group" });
        }

        // Remove user from members and admins
        group.members = group.members.filter(m => m.toString() !== myId.toString());
        const wasAdmin = group.admins.includes(myId);
        group.admins = group.admins.filter(a => a.toString() !== myId.toString());

        // Handle case where group becomes empty
        if (group.members.length === 0) {
            await Group.findByIdAndDelete(groupId);
            return res.status(200).json({ message: "Left group. Group deleted as it had no members remaining." });
        }

        // If user was creator, assign creator to oldest member
        if (group.creator.toString() === myId.toString()) {
            group.creator = group.members[0];
        }

        // If user was admin, and no admins left, promote another member
        if (wasAdmin && group.admins.length === 0) {
            group.admins.push(group.members[0]);
        }

        await group.save();

        // Send groupLeft event to client so they remove it immediately
        const socketId = getReceiverSocketId(myId);
        if (socketId) {
            io.to(socketId).emit("groupRemoved", { groupId });
        }

        await notifyGroupUpdate(group);

        res.status(200).json({ message: "Left group successfully" });
    } catch (error) {
        console.log("Error in leaveGroup controller:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

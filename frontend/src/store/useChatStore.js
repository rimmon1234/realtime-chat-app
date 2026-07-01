import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios.js";
import { useAuthStore } from "./useAuthStore.js";

export const useChatStore = create((set,get)=>({
    messages:[],
    users:[],
    groups:[],
    selectedUser:null,
    selectedGroup:null,
    unreadCounts:{},
    isUserLoading:false,
    isGroupsLoading:false,
    isMessagesLoading:false,
    isSendingMessage:false,

    getUsers: async ()=>{
        set({isUserLoading:true});
        try {
            const res = await axiosInstance.get("/messages/users");
            set({users:res.data});
        } catch (error) {
            toast.error(error.response.data.message);
        }finally{
            set({isUserLoading:false});
        }
    },
    getGroups: async () => {
        set({isGroupsLoading:true});
        try {
            const res = await axiosInstance.get("/groups");
            set({groups:res.data});
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to fetch groups");
        } finally {
            set({isGroupsLoading:false});
        }
    },
    getMessages: async(userId)=>{
        set({isMessagesLoading:true});
        try {
            const res = await axiosInstance(`/messages/${userId}`);
            set({messages:res.data});
            const { unreadCounts } = get();
            if (unreadCounts[userId]) {
                set({
                    unreadCounts: {
                        ...unreadCounts,
                        [userId]: 0
                    }
                });
            }
        } catch (error) {
            console.log(error.response?.data?.message);
        }
        finally{
            set({isMessagesLoading:false});
        }
    },
    getGroupMessages: async(groupId)=>{
        set({isMessagesLoading:true});
        try {
            const res = await axiosInstance(`/messages/group/${groupId}`);
            set({messages:res.data});
            const { unreadCounts } = get();
            if (unreadCounts[groupId]) {
                set({
                    unreadCounts: {
                        ...unreadCounts,
                        [groupId]: 0
                    }
                });
            }
        } catch (error) {
            console.log(error.response?.data?.message);
        }
        finally{
            set({isMessagesLoading:false});
        }
    },
    sendMessage: async (messageData)=>{
        set({isSendingMessage:true});
        const {selectedUser,messages} = get();
        try {
            const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`,messageData);
            set({messages:[...messages,res.data]});
        } catch (error) {
            toast.error(error.response.data.message);
        }
        finally{
            set({isSendingMessage:false});
        }
    },
    sendGroupMessage: async (groupId, messageData)=>{
        set({isSendingMessage:true});
        const {messages} = get();
        try {
            const res = await axiosInstance.post(`/messages/group/send/${groupId}`,messageData);
            set({messages:[...messages,res.data]});
        } catch (error) {
            toast.error(error.response.data.message);
        }
        finally{
            set({isSendingMessage:false});
        }
    },
    createGroup: async (groupData) => {
        try {
            const res = await axiosInstance.post("/groups", groupData);
            const { groups } = get();
            if (!groups.some(g => g._id === res.data._id)) {
                set({ groups: [res.data, ...groups] });
            }
            toast.success("Group created successfully!");
            return res.data;
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to create group");
            return null;
        }
    },
    updateGroup: async (groupId, groupData) => {
        try {
            const res = await axiosInstance.put(`/groups/${groupId}`, groupData);
            const updatedGroups = get().groups.map(g => g._id === groupId ? res.data : g);
            set({ groups: updatedGroups });
            if (get().selectedGroup?._id === groupId) {
                set({ selectedGroup: res.data });
            }
            toast.success("Group updated successfully!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to update group");
        }
    },
    addGroupMembers: async (groupId, userIds) => {
        try {
            const res = await axiosInstance.post(`/groups/${groupId}/members`, { userIds });
            const updatedGroups = get().groups.map(g => g._id === groupId ? res.data : g);
            set({ groups: updatedGroups });
            if (get().selectedGroup?._id === groupId) {
                set({ selectedGroup: res.data });
            }
            toast.success("Members added successfully!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to add members");
        }
    },
    removeGroupMember: async (groupId, userId) => {
        try {
            const res = await axiosInstance.delete(`/groups/${groupId}/members/${userId}`);
            const updatedGroups = get().groups.map(g => g._id === groupId ? res.data : g);
            set({ groups: updatedGroups });
            if (get().selectedGroup?._id === groupId) {
                set({ selectedGroup: res.data });
            }
            toast.success("Member removed successfully!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to remove member");
        }
    },
    promoteGroupAdmin: async (groupId, userId) => {
        try {
            const res = await axiosInstance.post(`/groups/${groupId}/admins/${userId}`);
            const updatedGroups = get().groups.map(g => g._id === groupId ? res.data : g);
            set({ groups: updatedGroups });
            if (get().selectedGroup?._id === groupId) {
                set({ selectedGroup: res.data });
            }
            toast.success("Promoted to admin!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to promote admin");
        }
    },
    demoteGroupAdmin: async (groupId, userId) => {
        try {
            const res = await axiosInstance.delete(`/groups/${groupId}/admins/${userId}`);
            const updatedGroups = get().groups.map(g => g._id === groupId ? res.data : g);
            set({ groups: updatedGroups });
            if (get().selectedGroup?._id === groupId) {
                set({ selectedGroup: res.data });
            }
            toast.success("Demoted from admin!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to demote admin");
        }
    },
    leaveGroup: async (groupId) => {
        try {
            await axiosInstance.post(`/groups/${groupId}/leave`);
            const updatedGroups = get().groups.filter(g => g._id !== groupId);
            set({ groups: updatedGroups });
            if (get().selectedGroup?._id === groupId) {
                set({ selectedGroup: null });
            }
            toast.success("Left group successfully!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to leave group");
        }
    },
    subscribeToMessages:()=>{
        const socket=useAuthStore.getState().socket;
        if(!socket) return;
        
        socket.off("newMessage");
        socket.on("newMessage",(newMessage)=>{
            const {selectedUser,messages,unreadCounts}=get();
            if(selectedUser && newMessage.senderId===selectedUser._id){
                set({
                    messages:[...messages,newMessage]
                });
            } else {
                const count = unreadCounts[newMessage.senderId] || 0;
                set({
                    unreadCounts: {
                        ...unreadCounts,
                        [newMessage.senderId]: count + 1
                    }
                });
            }
        });

        socket.off("newGroupMessage");
        socket.on("newGroupMessage",(newGroupMsg)=>{
            const {selectedGroup,messages,unreadCounts}=get();
            if(selectedGroup && newGroupMsg.groupId===selectedGroup._id){
                set({
                    messages:[...messages,newGroupMsg]
                });
            } else {
                const count = unreadCounts[newGroupMsg.groupId] || 0;
                set({
                    unreadCounts: {
                        ...unreadCounts,
                        [newGroupMsg.groupId]: count + 1
                    }
                });
            }
        });

        socket.off("groupCreated");
        socket.on("groupCreated", (group) => {
            const { groups } = get();
            if (!groups.some(g => g._id === group._id)) {
                set({ groups: [group, ...groups] });
            }
        });

        socket.off("groupUpdated");
        socket.on("groupUpdated", (group) => {
            const { groups, selectedGroup } = get();
            const updatedGroups = groups.map(g => g._id === group._id ? group : g);
            set({ groups: updatedGroups });
            if (selectedGroup?._id === group._id) {
                set({ selectedGroup: group });
            }
        });

        socket.off("groupRemoved");
        socket.on("groupRemoved", ({ groupId }) => {
            const { groups, selectedGroup } = get();
            set({ groups: groups.filter(g => g._id !== groupId) });
            if (selectedGroup?._id === groupId) {
                set({ selectedGroup: null });
                toast.error("You were removed or left this group.");
            }
        });
    },
    unsubscribeFromMessages:()=>{
        const socket=useAuthStore.getState().socket;
        if(socket) {
            socket.off("newMessage");
            socket.off("newGroupMessage");
            socket.off("groupCreated");
            socket.off("groupUpdated");
            socket.off("groupRemoved");
        }
    },
    setSelectedUser:async(selectedUser)=>{
        set({selectedUser, selectedGroup: null});
        if(selectedUser){
            const {unreadCounts}=get();
            if(unreadCounts[selectedUser._id]){
                set({
                    unreadCounts:{
                        ...unreadCounts,
                        [selectedUser._id]:0
                    }
                });
            }
        }
    },
    setSelectedGroup:async(selectedGroup)=>{
        set({selectedGroup, selectedUser: null});
        if(selectedGroup){
            const {unreadCounts}=get();
            if(unreadCounts[selectedGroup._id]){
                set({
                    unreadCounts:{
                        ...unreadCounts,
                        [selectedGroup._id]:0
                    }
                });
            }
        }
    },
}));
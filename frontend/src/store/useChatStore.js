import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios.js";
import { useAuthStore } from "./useAuthStore.js";

export const useChatStore = create((set,get)=>({
    messages:[],
    users:[],
    selectedUser:null,
    unreadCounts:{},
    isUserLoading:false,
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
            console.log(error.response.data.message);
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
    },
    unsubscribeFromMessages:()=>{
        const socket=useAuthStore.getState().socket;
        if(socket) socket.off("newMessage");
    },
    setSelectedUser:async(selectedUser)=>{
        set({selectedUser});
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
}));
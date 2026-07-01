import React, { useEffect, useRef } from 'react';
import { useChatStore } from '../store/useChatStore.js';
import MessageInput from './MessageInput.jsx';
import ChatHeader from './ChatHeader.jsx';
import MessageSkeleton from './skeletons/messageSkeleton.jsx';
import { useAuthStore } from '../store/useAuthStore.js';
import { formatMessageTime, formatMessageDateSeparator } from '../lib/utils.js';

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    getGroupMessages,
    isMessagesLoading,
    selectedUser,
    selectedGroup
  } = useChatStore();

  const { authUser } = useAuthStore();
  const messageEndRef = useRef(null);

  useEffect(() => {
    if (selectedUser) {
      getMessages(selectedUser._id);
    } else if (selectedGroup) {
      getGroupMessages(selectedGroup._id);
    }
  }, [selectedUser?._id, selectedGroup?._id, getMessages, getGroupMessages]);

  useEffect(() => {
    if (messageEndRef.current && messages) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto bg-base-100">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-auto bg-base-100">
      <ChatHeader />
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => {
          // senderId might be populated as an object, or simple string
          const senderIdStr = typeof message.senderId === 'object' ? message.senderId?._id : message.senderId;
          const isMyMessage = senderIdStr === authUser._id;

          const avatarSrc = isMyMessage
            ? (authUser.profilePics || "/avatar.png")
            : (selectedUser
                ? (selectedUser.profilePics || "/avatar.png")
                : (message.senderId?.profilePics || "/avatar.png")
              );

          const senderName = isMyMessage ? "" : (message.senderId?.fullName || "Group Member");

          const showDateSeparator = index === 0 || (() => {
            const prevDate = new Date(messages[index - 1].createdAt);
            const currDate = new Date(message.createdAt);
            return prevDate.toDateString() !== currDate.toDateString();
          })();

          return (
            <React.Fragment key={message._id}>
              {showDateSeparator && (
                <div className="flex justify-center my-4 select-none">
                  <span className="bg-base-300 text-base-content/75 px-3 py-1 rounded-full text-[10px] font-bold uppercase shadow-sm border border-base-300">
                    {formatMessageDateSeparator(message.createdAt)}
                  </span>
                </div>
              )}
              <div
                className={`chat ${isMyMessage ? "chat-end" : "chat-start"}`}
                ref={messageEndRef}
              >
                <div className="chat-image avatar">
                  <div className="size-10 rounded-full border border-base-300">
                    <img
                      src={avatarSrc}
                      alt="profile pic"
                      className="object-cover size-10 rounded-full"
                    />
                  </div>
                </div>
                
                <div className="chat-header mb-1">
                  <time className="text-xs opacity-50 ml-1">
                    {formatMessageTime(message.createdAt)}
                  </time>
                </div>

                <div className="chat-bubble flex flex-col">
                  {/* Show sender's name in group messages if not sent by me */}
                  {selectedGroup && !isMyMessage && (
                    <span className="text-[11px] font-bold text-primary mb-1 select-none">
                      {senderName}
                    </span>
                  )}
                  {message.image && (
                    <img
                      src={message.image}
                      alt="Attachment"
                      className="sm:max-w-[200px] rounded-md mb-2"
                    />
                  )}
                  {message.text && <p className="text-sm leading-relaxed">{message.text}</p>}
                </div>
              </div>
            </React.Fragment>
          );
        })}
        {messages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center h-full text-zinc-500 py-12 text-sm">
            Say hi to start the conversation!
          </div>
        )}
      </div>
      <MessageInput />
    </div>
  );
};

export default ChatContainer;
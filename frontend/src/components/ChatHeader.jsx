import { X, Info, Users } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { useState } from "react";
import GroupInfoModal from "./GroupInfoModal.jsx";

const ChatHeader = () => {
  const { selectedUser, setSelectedUser, selectedGroup, setSelectedGroup } = useChatStore();
  const { onlineUsers, authUser } = useAuthStore();
  const [isGroupInfoOpen, setIsGroupInfoOpen] = useState(false);

  if (!selectedUser && !selectedGroup) return null;

  const handleClose = () => {
    if (selectedUser) setSelectedUser(null);
    if (selectedGroup) setSelectedGroup(null);
  };

  const myId = authUser?._id?.toString();

  // If group is selected
  if (selectedGroup) {
    // Generate a nice subtitle listing member names (e.g. "You, John, Sarah")
    const memberNames = selectedGroup.members.map(member => {
      if (member._id?.toString() === myId) return "You";
      return member.fullName?.split(" ")[0]; // just first names
    }).filter(Boolean).join(", ");

    return (
      <div className="p-2.5 border-b border-base-300">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-3 flex-1">
            <div className="avatar">
              {selectedGroup.groupIcon ? (
                <div className="size-10 rounded-full relative">
                  <img
                    src={selectedGroup.groupIcon}
                    alt={selectedGroup.name}
                  />
                </div>
              ) : (
                <div className="size-10 rounded-full bg-base-200 flex items-center justify-center border border-base-300">
                  <Users className="size-5 text-zinc-500" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-sm truncate">{selectedGroup.name}</h3>
              <p className="text-xs text-base-content/60 truncate max-w-[250px] sm:max-w-md">
                {memberNames || `${selectedGroup.members.length} members`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Group Info Icon */}
            <button
              onClick={() => setIsGroupInfoOpen(true)}
              className="btn btn-ghost btn-circle btn-sm text-zinc-400 hover:text-base-content"
            >
              <Info className="size-5" />
            </button>
            {/* Close Chat Icon */}
            <button
              onClick={handleClose}
              className="btn btn-ghost btn-circle btn-sm"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Group Info Modal Dashboard */}
        {isGroupInfoOpen && (
          <GroupInfoModal
            isOpen={isGroupInfoOpen}
            onClose={() => setIsGroupInfoOpen(false)}
          />
        )}
      </div>
    );
  }

  // If direct chat is selected
  return (
    <div className="p-2.5 border-b border-base-300">
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-3 flex-1">
          <div className="avatar">
            <div className="size-10 rounded-full relative">
              <img
                src={selectedUser.profilePics || "/avatar.png"}
                alt={selectedUser.fullName}
              />
            </div>
          </div>

          <div>
            <h3 className="font-medium">{selectedUser.fullName}</h3>
            <p className="text-sm text-base-content/70">
              {onlineUsers?.includes(selectedUser._id)
                ? "Online"
                : "Offline"}
            </p>
          </div>
        </div>

        <button
            onClick={handleClose}
            className="btn btn-ghost btn-circle"
            >
            <X className="size-5" />
        </button>
      </div>
    </div>
  );
};

export default ChatHeader;

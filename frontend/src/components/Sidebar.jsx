import React, { useEffect, useState } from 'react';
import { useChatStore } from '../store/useChatStore.js';
import SidebarSkeleton from './skeletons/SidebarSkeleton.jsx';
import { useAuthStore } from '../store/useAuthStore.js';
import { Users, Plus, MessageSquare, Camera } from 'lucide-react';
import toast from 'react-hot-toast';

const Sidebar = () => {
  const {
    getUsers,
    users,
    getGroups,
    groups,
    selectedUser,
    setSelectedUser,
    selectedGroup,
    setSelectedGroup,
    isUsersLoading,
    isGroupsLoading,
    unreadCounts = {},
    createGroup
  } = useChatStore();

  const { onlineUsers } = useAuthStore();
  const [showOnlineOnly, setShowOnlineOnly] = useState(false);
  const [activeTab, setActiveTab] = useState("chats"); // "chats" or "groups"
  
  // Create Group Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [groupIcon, setGroupIcon] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

  const totalDirectUnread = users.reduce((acc, user) => acc + (unreadCounts[user._id] || 0), 0);
  const totalGroupUnread = groups.reduce((acc, group) => acc + (unreadCounts[group._id] || 0), 0);
  const onlineContactsCount = users.filter(user => onlineUsers.includes(user._id)).length;

  useEffect(() => {
    getUsers();
    getGroups();
  }, [getUsers, getGroups]);

  const handleIconChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setGroupIcon(reader.result);
    };
  };

  const handleToggleMember = (userId) => {
    if (selectedMembers.includes(userId)) {
      setSelectedMembers(selectedMembers.filter(id => id !== userId));
    } else {
      setSelectedMembers([...selectedMembers, userId]);
    }
  };

  const handleCreateGroupSubmit = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) {
      toast.error("Group name is required");
      return;
    }
    if (selectedMembers.length < 2) {
      toast.error("Please select at least 2 members to create a group");
      return;
    }
    setIsCreating(true);
    try {
      const newGroup = await createGroup({
        name: groupName.trim(),
        description: groupDesc.trim(),
        groupIcon: groupIcon,
        members: selectedMembers
      });
      if (newGroup) {
        setShowCreateModal(false);
        setGroupName("");
        setGroupDesc("");
        setGroupIcon("");
        setSelectedMembers([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsCreating(false);
    }
  };

  const filteredUser = showOnlineOnly ? users.filter(user => onlineUsers.includes(user._id)) : users;

  if (isUsersLoading || isGroupsLoading) return <SidebarSkeleton />;

  return (
    <aside className="h-full w-20 lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
      {/* Header section */}
      <div className="border-b border-base-300 w-full p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="size-6 text-primary" />
            <span className="font-semibold hidden lg:block text-lg">Chats</span>
          </div>
        </div>

        {/* Tab selection */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setActiveTab("chats")}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              activeTab === "chats"
                ? "bg-primary text-primary-content"
                : "bg-base-300 hover:bg-base-200 text-base-content/80"
            }`}
          >
            <span>Chats</span>
            {totalDirectUnread > 0 && (
              <span className="bg-error text-error-content text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center justify-center min-w-5 h-5">
                {totalDirectUnread}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("groups")}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              activeTab === "groups"
                ? "bg-primary text-primary-content"
                : "bg-base-300 hover:bg-base-200 text-base-content/80"
            }`}
          >
            <span>Groups</span>
            {totalGroupUnread > 0 && (
              <span className="bg-error text-error-content text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center justify-center min-w-5 h-5">
                {totalGroupUnread}
              </span>
            )}
          </button>
        </div>

        {/* Create Group Button for Groups Tab */}
        {activeTab === "groups" && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="w-full mt-3 btn btn-primary btn-sm flex items-center justify-center gap-2 rounded-lg"
          >
            <Plus className="size-4" /> Create Group
          </button>
        )}

        {/* Online filter toggle for Chats Tab */}
        {activeTab === "chats" && (
          <div className="mt-3 hidden lg:flex items-center gap-2">
            <label className="cursor-pointer flex items-center gap-2">
              <input
                type="checkbox"
                checked={showOnlineOnly}
                onChange={(e) => setShowOnlineOnly(e.target.checked)}
                className="checkbox checkbox-sm checkbox-primary"
              />
              <span className="text-sm">Show online only</span>
            </label>
            <span className="text-xs text-zinc-500">({onlineContactsCount})</span>
          </div>
        )}
      </div>

      {/* Main List */}
      <div className="overflow-y-auto w-full py-3 flex-1">
        {activeTab === "chats" ? (
          <>
            {filteredUser.map((user) => (
              <button
                key={user._id}
                onClick={() => setSelectedUser(user)}
                className={`
                  w-full p-3 flex items-center gap-3
                  hover:bg-base-300 transition-colors
                  ${selectedUser?._id === user._id ? "bg-base-300 ring-1 ring-base-300" : ""}
                `}
              >
                <div className="relative mx-auto lg:mx-0">
                  <img
                    src={user.profilePics || "/avatar.png"}
                    alt={user.fullName}
                    className="size-12 object-cover rounded-full"
                  />
                  {onlineUsers.includes(user._id) && (
                    <span className="absolute bottom-0 right-0 size-3 bg-green-500 rounded-full ring-2 ring-base-100" />
                  )}
                  {unreadCounts[user._id] > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-primary-content text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center lg:hidden">
                      {unreadCounts[user._id]}
                    </span>
                  )}
                </div>

                <div className="hidden lg:flex justify-between items-center flex-1 min-w-0">
                  <div className="text-left min-w-0">
                    <div className="font-medium truncate">{user.fullName}</div>
                    <div className="text-sm text-zinc-400">
                      {onlineUsers.includes(user._id) ? "Online" : "Offline"}
                    </div>
                  </div>
                  {unreadCounts[user._id] > 0 && (
                    <span className="bg-primary text-primary-content text-xs font-semibold px-2 py-0.5 rounded-full">
                      {unreadCounts[user._id]}
                    </span>
                  )}
                </div>
              </button>
            ))}
            {filteredUser.length === 0 && (
              <div className="text-center text-zinc-500 py-8 text-sm">No online users</div>
            )}
          </>
        ) : (
          <>
            {groups.map((group) => (
              <button
                key={group._id}
                onClick={() => setSelectedGroup(group)}
                className={`
                  w-full p-3 flex items-center gap-3
                  hover:bg-base-300 transition-colors
                  ${selectedGroup?._id === group._id ? "bg-base-300 ring-1 ring-base-300" : ""}
                `}
              >
                <div className="relative mx-auto lg:mx-0">
                  {group.groupIcon ? (
                    <img
                      src={group.groupIcon}
                      alt={group.name}
                      className="size-12 object-cover rounded-full"
                    />
                  ) : (
                    <div className="size-12 bg-base-200 rounded-full flex items-center justify-center border border-base-300">
                      <Users className="size-6 text-zinc-500" />
                    </div>
                  )}
                  {unreadCounts[group._id] > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-primary-content text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center lg:hidden">
                      {unreadCounts[group._id]}
                    </span>
                  )}
                </div>

                <div className="hidden lg:flex justify-between items-center flex-1 min-w-0">
                  <div className="text-left min-w-0">
                    <div className="font-medium truncate">{group.name}</div>
                    <div className="text-sm text-zinc-400 truncate">
                      {group.members.length} members
                    </div>
                  </div>
                  {unreadCounts[group._id] > 0 && (
                    <span className="bg-primary text-primary-content text-xs font-semibold px-2 py-0.5 rounded-full">
                      {unreadCounts[group._id]}
                    </span>
                  )}
                </div>
              </button>
            ))}
            {groups.length === 0 && (
              <div className="text-center text-zinc-500 py-8 text-sm">No groups joined yet</div>
            )}
          </>
        )}
      </div>

      {/* Create Group Modal */}
      {showCreateModal && (
        <div className="modal modal-open">
          <div className="modal-box bg-base-100 max-w-md border border-base-300 rounded-xl shadow-xl">
            <h3 className="font-bold text-lg mb-4 text-center">Create New Group</h3>
            <form onSubmit={handleCreateGroupSubmit} className="space-y-4">
              {/* Group icon upload */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative">
                  {groupIcon ? (
                    <img
                      src={groupIcon}
                      alt="Preview"
                      className="size-20 rounded-full object-cover border-2 border-primary"
                    />
                  ) : (
                    <div className="size-20 rounded-full bg-base-200 flex items-center justify-center border-2 border-dashed border-base-300">
                      <Users className="size-8 text-zinc-400" />
                    </div>
                  )}
                  <label className="absolute bottom-0 right-0 bg-primary hover:scale-105 p-1.5 rounded-full cursor-pointer transition-all duration-200">
                    <Camera className="w-3.5 h-3.5 text-primary-content" />
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleIconChange}
                    />
                  </label>
                </div>
                <span className="text-xs text-zinc-400">Upload Group Icon</span>
              </div>

              {/* Group inputs */}
              <div className="form-control w-full">
                <label className="label py-1">
                  <span className="label-text font-semibold text-xs">Group Name *</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., Family Chat"
                  className="input input-bordered w-full input-sm"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                />
              </div>

              <div className="form-control w-full">
                <label className="label py-1">
                  <span className="label-text font-semibold text-xs">Description</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., A group for everyone"
                  className="input input-bordered w-full input-sm"
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                />
              </div>

              {/* Members check list */}
              <div className="form-control w-full">
                <label className="label py-1">
                  <span className="label-text font-semibold text-xs">Add Members</span>
                </label>
                <div className="border border-base-300 rounded-lg max-h-40 overflow-y-auto p-2 space-y-1 bg-base-200/50">
                  {users.map((user) => (
                    <label
                      key={user._id}
                      className="flex items-center gap-2 p-1.5 rounded hover:bg-base-300 cursor-pointer text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(user._id)}
                        onChange={() => handleToggleMember(user._id)}
                        className="checkbox checkbox-xs checkbox-primary"
                      />
                      <img
                        src={user.profilePics || "/avatar.png"}
                        alt={user.fullName}
                        className="size-6 rounded-full object-cover"
                      />
                      <span className="truncate">{user.fullName}</span>
                    </label>
                  ))}
                  {users.length === 0 && (
                    <div className="text-center text-xs text-zinc-500 py-4">No users found</div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="modal-action flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setGroupName("");
                    setGroupDesc("");
                    setGroupIcon("");
                    setSelectedMembers([]);
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="btn btn-primary btn-sm min-w-20"
                >
                  {isCreating ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
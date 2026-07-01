import React, { useState } from 'react';
import { useChatStore } from '../store/useChatStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { X, Users, Camera, Edit2, ShieldAlert, UserMinus, UserPlus, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';

const GroupInfoModal = ({ isOpen, onClose }) => {
  const { selectedGroup, updateGroup, addGroupMembers, removeGroupMember, promoteGroupAdmin, demoteGroupAdmin, leaveGroup, users } = useChatStore();
  const { authUser } = useAuthStore();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(selectedGroup?.name || "");
  const [description, setDescription] = useState(selectedGroup?.description || "");
  const [icon, setIcon] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  
  // State for Add Members drawer/section
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [selectedToAdd, setSelectedToAdd] = useState([]);

  if (!isOpen || !selectedGroup) return null;

  const myId = authUser._id.toString();
  
  const isAdmin = selectedGroup.admins.some(admin => 
    (typeof admin === 'string' ? admin : admin._id.toString()) === myId
  );
  
  const isCreator = (typeof selectedGroup.creator === 'string' 
    ? selectedGroup.creator 
    : selectedGroup.creator._id.toString()) === myId;

  const handleIconChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      setIcon(reader.result);
      setIsUpdating(true);
      await updateGroup(selectedGroup._id, { groupIcon: reader.result });
      setIsUpdating(false);
    };
  };

  const handleUpdateInfo = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Group name cannot be empty");
    setIsUpdating(true);
    await updateGroup(selectedGroup._id, { name: name.trim(), description: description.trim() });
    setIsUpdating(false);
    setIsEditing(false);
  };

  const handleToggleAddUser = (userId) => {
    if (selectedToAdd.includes(userId)) {
      setSelectedToAdd(selectedToAdd.filter(id => id !== userId));
    } else {
      setSelectedToAdd([...selectedToAdd, userId]);
    }
  };

  const handleAddMembersSubmit = async () => {
    if (selectedToAdd.length === 0) return;
    await addGroupMembers(selectedGroup._id, selectedToAdd);
    setSelectedToAdd([]);
    setShowAddMembers(false);
  };

  const handleLeaveConfirm = async () => {
    if (window.confirm("Are you sure you want to leave this group?")) {
      await leaveGroup(selectedGroup._id);
      onClose();
    }
  };

  // Filter contacts that are not currently in the group
  const nonGroupUsers = users.filter(user => 
    !selectedGroup.members.some(member => member._id.toString() === user._id.toString())
  );

  return (
    <div className="modal modal-open">
      <div className="modal-box bg-base-100 max-w-lg border border-base-300 rounded-xl shadow-2xl relative overflow-y-auto max-h-[90vh] p-6">
        
        {/* Close Button */}
        <button onClick={onClose} className="absolute right-4 top-4 btn btn-ghost btn-sm btn-circle">
          <X className="size-5" />
        </button>

        {/* Group Info Header */}
        <div className="flex flex-col items-center text-center mt-2 border-b border-base-300 pb-4">
          <div className="relative mb-3">
            {selectedGroup.groupIcon ? (
              <img
                src={selectedGroup.groupIcon}
                alt={selectedGroup.name}
                className="size-24 rounded-full object-cover border-4 border-primary"
              />
            ) : (
              <div className="size-24 rounded-full bg-base-200 flex items-center justify-center border-4 border-dashed border-base-300">
                <Users className="size-10 text-zinc-400" />
              </div>
            )}
            
            {isAdmin && (
              <label className="absolute bottom-0 right-0 bg-primary hover:scale-105 p-2 rounded-full cursor-pointer transition-all duration-200">
                <Camera className="w-4 h-4 text-primary-content" />
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleIconChange}
                  disabled={isUpdating}
                />
              </label>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleUpdateInfo} className="w-full space-y-2 mt-2">
              <input
                type="text"
                className="input input-bordered input-sm w-full font-bold text-center"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <textarea
                className="textarea textarea-bordered textarea-sm w-full text-center"
                placeholder="Group description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="flex justify-center gap-2">
                <button type="button" onClick={() => setIsEditing(false)} className="btn btn-ghost btn-xs">Cancel</button>
                <button type="submit" disabled={isUpdating} className="btn btn-primary btn-xs">Save</button>
              </div>
            </form>
          ) : (
            <>
              <h2 className="text-xl font-bold flex items-center gap-2">
                {selectedGroup.name}
                {isAdmin && (
                  <button onClick={() => setIsEditing(true)} className="btn btn-ghost btn-circle btn-xs text-zinc-400 hover:text-base-content">
                    <Edit2 className="size-3.5" />
                  </button>
                )}
              </h2>
              <p className="text-zinc-500 text-sm mt-1 max-w-sm italic">
                {selectedGroup.description || "No description set"}
              </p>
            </>
          )}

          <div className="text-xs text-zinc-400 mt-2">
            Created by: <span className="font-semibold">{selectedGroup.creator?.fullName || "System"}</span>
          </div>
        </div>

        {/* Member Management Section */}
        <div className="py-4">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <Users className="size-4 text-primary" /> Members ({selectedGroup.members.length})
            </h3>
            {isAdmin && !showAddMembers && (
              <button onClick={() => setShowAddMembers(true)} className="btn btn-primary btn-xs flex items-center gap-1">
                <UserPlus className="size-3" /> Add People
              </button>
            )}
          </div>

          {/* Add Members UI */}
          {showAddMembers && (
            <div className="border border-base-300 rounded-lg p-3 bg-base-200/50 mb-4 space-y-3">
              <h4 className="font-bold text-xs">Select Contacts to Add</h4>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {nonGroupUsers.map((user) => (
                  <label key={user._id} className="flex items-center gap-2 p-1.5 rounded hover:bg-base-300 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={selectedToAdd.includes(user._id)}
                      onChange={() => handleToggleAddUser(user._id)}
                      className="checkbox checkbox-xs checkbox-primary"
                    />
                    <img src={user.profilePics || "/avatar.png"} alt={user.fullName} className="size-5 rounded-full object-cover" />
                    <span className="truncate">{user.fullName}</span>
                  </label>
                ))}
                {nonGroupUsers.length === 0 && (
                  <div className="text-center text-xs text-zinc-500 py-3">All contacts are already members</div>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => { setShowAddMembers(false); setSelectedToAdd([]); }} className="btn btn-ghost btn-xs">Cancel</button>
                <button onClick={handleAddMembersSubmit} disabled={selectedToAdd.length === 0} className="btn btn-primary btn-xs">Add Selected</button>
              </div>
            </div>
          )}

          {/* Members List */}
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {selectedGroup.members.map((member) => {
              const isMemAdmin = selectedGroup.admins.some(admin => 
                (typeof admin === 'string' ? admin : admin._id.toString()) === member._id.toString()
              );
              const isMemCreator = (typeof selectedGroup.creator === 'string' 
                ? selectedGroup.creator 
                : selectedGroup.creator._id.toString()) === member._id.toString();

              return (
                <div key={member._id} className="flex items-center justify-between p-2 rounded-lg hover:bg-base-200 transition-colors">
                  <div className="flex items-center gap-3">
                    <img
                      src={member.profilePics || "/avatar.png"}
                      alt={member.fullName}
                      className="size-10 rounded-full object-cover border border-base-300"
                    />
                    <div>
                      <div className="font-medium text-sm flex items-center gap-1.5">
                        {member.fullName}
                        {member._id.toString() === myId && <span className="text-xs text-primary font-normal">(You)</span>}
                      </div>
                      <div className="flex gap-1.5 mt-0.5">
                        {isMemCreator && <span className="badge badge-primary text-[10px] py-0 px-1.5 h-auto">Group Creator</span>}
                        {isMemAdmin && !isMemCreator && <span className="badge badge-secondary text-[10px] py-0 px-1.5 h-auto">Admin</span>}
                      </div>
                    </div>
                  </div>

                  {/* Actions Dropdown - only available if logged-in user is admin AND this member is not themselves */}
                  {isAdmin && member._id.toString() !== myId && (
                    <div className="dropdown dropdown-left dropdown-end">
                      <label tabIndex={0} className="btn btn-ghost btn-xs btn-circle">
                        ⋮
                      </label>
                      <ul tabIndex={0} className="dropdown-content menu p-2 shadow bg-base-100 border border-base-300 rounded-box w-44 z-50 text-xs">
                        {/* Admin Promotion / Demotion */}
                        {isMemAdmin ? (
                          !isMemCreator && (
                            <li>
                              <button onClick={() => demoteGroupAdmin(selectedGroup._id, member._id)} className="text-warning">
                                <ShieldAlert className="size-3.5" /> Dismiss as Admin
                              </button>
                            </li>
                          )
                        ) : (
                          <li>
                            <button onClick={() => promoteGroupAdmin(selectedGroup._id, member._id)} className="text-primary">
                              <ShieldAlert className="size-3.5" /> Make Group Admin
                            </button>
                          </li>
                        )}

                        {/* Remove Member - cannot remove the group creator */}
                        {!isMemCreator && (
                          <li>
                            <button onClick={() => {
                              if (window.confirm(`Remove ${member.fullName} from group?`)) {
                                removeGroupMember(selectedGroup._id, member._id);
                              }
                            }} className="text-error">
                              <UserMinus className="size-3.5" /> Remove Member
                            </button>
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="modal-action border-t border-base-300 pt-4 flex justify-between items-center">
          <button onClick={handleLeaveConfirm} className="btn btn-error btn-outline btn-sm flex items-center gap-1.5">
            <LogOut className="size-4" /> Leave Group
          </button>
          <button onClick={onClose} className="btn btn-ghost btn-sm">Close</button>
        </div>

      </div>
    </div>
  );
};

export default GroupInfoModal;

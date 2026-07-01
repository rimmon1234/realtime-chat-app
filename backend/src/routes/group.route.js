import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
    createGroup,
    getGroups,
    getGroupDetails,
    updateGroup,
    addMembers,
    removeMember,
    promoteAdmin,
    demoteAdmin,
    leaveGroup
} from "../controller/group.controller.js";

const router = express.Router();

router.post("/", protectRoute, createGroup);
router.get("/", protectRoute, getGroups);
router.get("/:id", protectRoute, getGroupDetails);
router.put("/:id", protectRoute, updateGroup);
router.post("/:id/members", protectRoute, addMembers);
router.delete("/:id/members/:userId", protectRoute, removeMember);
router.post("/:id/admins/:userId", protectRoute, promoteAdmin);
router.delete("/:id/admins/:userId", protectRoute, demoteAdmin);
router.post("/:id/leave", protectRoute, leaveGroup);

export default router;

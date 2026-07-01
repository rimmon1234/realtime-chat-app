import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getMessages, getUsersForSidebar,sendMessage, getGroupMessages, sendGroupMessage } from "../controller/message.controller.js";
const router = express.Router();

router.get("/users",protectRoute,getUsersForSidebar);
router.get("/group/:groupId",protectRoute,getGroupMessages);
router.post("/group/send/:groupId",protectRoute,sendGroupMessage);
router.get("/:id",protectRoute,getMessages);
router.post("/send/:id",protectRoute,sendMessage);

export default router;
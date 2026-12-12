
import { Router } from "express";

import {
  register,
  login,
  getSession,
  forgotPassword,
  logout,
} from "../controllers/auth.controller";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/session", getSession);
router.post("/forgot-password", forgotPassword);
router.post("/logout", logout);

export default router;

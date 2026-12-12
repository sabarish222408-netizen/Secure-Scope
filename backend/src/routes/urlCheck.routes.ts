import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { checkUrl } from "../controllers/urlCheck.controller";

const router = Router();
const urlCheckRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many URL checks. Try again in a minute.",
  },
});

router.post("/url-check", urlCheckRateLimit, checkUrl);

export default router;

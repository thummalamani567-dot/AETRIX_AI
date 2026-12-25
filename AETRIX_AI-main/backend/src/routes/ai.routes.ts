import { Router } from "express";
import {
  handleChat,
  handleGenerateImage,
  handleSummarizePdf,
} from "../controllers/ai.controller";

const aiRouter = Router();

aiRouter.post("/chat", handleChat);
aiRouter.post("/generate-image", handleGenerateImage);
aiRouter.post("/summarize-pdf", handleSummarizePdf);

export default aiRouter;

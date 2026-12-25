import { Request, Response } from "express";
import {
  generateChatResponse,
  generateImageFromPrompt,
  summarizePdfDocument,
} from "../services/gemini.service";

export async function handleChat(req: Request, res: Response) {
  try {
    const { messages, model } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const text = await generateChatResponse(messages, model);
    return res.json({ text });
  } catch (err: any) {
    console.error("Gemini API Error in /api/chat:", err);
    return res.status(500).json({
      error:
        err.message || "An error occurred while contacting the AI service.",
    });
  }
}

export async function handleGenerateImage(req: Request, res: Response) {
  try {
    const { prompt, aspectRatio } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const imageUrl = await generateImageFromPrompt(prompt, aspectRatio);
    return res.json({ imageUrl });
  } catch (err: any) {
    console.error("Gemini API Error in /api/generate-image:", err);
    return res.status(500).json({
      error: err.message || "An error occurred during image generation.",
    });
  }
}

export async function handleSummarizePdf(req: Request, res: Response) {
  try {
    const { pdfName, pdfSize, mockText } = req.body;

    const summary = await summarizePdfDocument(pdfName, pdfSize, mockText);
    return res.json({ summary });
  } catch (err: any) {
    console.error("Gemini API Error in /api/summarize-pdf:", err);
    return res.status(500).json({
      error: err.message || "An error occurred during PDF summarization.",
    });
  }
}

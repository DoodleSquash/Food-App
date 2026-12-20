import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { addFood, listFood, removeFood } from '../controllers/foodController.js';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const imagesDir = path.resolve(__dirname, "../../frontend/public/images");

const foodRouter = express.Router();

// Use memory storage on Vercel (ephemeral read-only filesystem) and disk storage locally
const storage = process.env.VERCEL
    ? multer.memoryStorage()
    : multer.diskStorage({
        destination: (req, file, cb) => {
            fs.mkdirSync(imagesDir, { recursive: true });
            cb(null, imagesDir);
        },
        filename: (req, file, cb) => {
            cb(null, `${Date.now()}${file.originalname}`);
        }
    });

const upload = multer({
    storage,
    limits: { fileSize: 4 * 1024 * 1024 }
});

foodRouter.post("/add", upload.single("image"), addFood);
foodRouter.get("/list", listFood);
foodRouter.post("/remove", removeFood);

export default foodRouter;

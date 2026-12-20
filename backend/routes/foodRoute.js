import express from 'express';
import fs from 'fs';
import { addFood, listFood, removeFood } from '../controllers/foodController.js';
import multer from 'multer';

const foodRouter = express.Router();

// Use memory storage on Vercel (ephemeral read-only filesystem) and disk storage locally
const storage = process.env.VERCEL
    ? multer.memoryStorage()
    : multer.diskStorage({
        destination: (req, file, cb) => {
            fs.mkdirSync("public/images", { recursive: true });
            cb(null, "public/images");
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

import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { connectDB } from "./config/db.js";
import foodRouter from './routes/foodRoute.js';
import userRouter from './routes/userRoute.js';
import orderRouter from './routes/orderRoute.js';
import cartRouter from './routes/cartRoute.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load the single root .env file in local dev (Vercel injects env vars directly)
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// app config
const app = express();
const port = process.env.PORT || 4000;

// middleware
app.use(cors());
app.use(express.json());

// Ensure MongoDB is connected before handling API routes (works for serverless & local dev)
app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Database connection error:", error.message);
        res.status(500).json({ success: false, message: "Database connection failed" });
    }
});

// api endpoints
app.use("/api/food", foodRouter);
if (!process.env.VERCEL) {
    app.use("/images", express.static(path.resolve(__dirname, "../frontend/public/images")));
}
app.use("/api/user", userRouter);
app.use("/api/cart", cartRouter);
app.use("/api/order", orderRouter);

app.get("/", (req, res) => {
    res.send("API WORKING");
});

export default app;

if (!process.env.VERCEL) {
    app.listen(port, '0.0.0.0', () => {
        console.log(`Server is running on port ${port}`);
    });
}

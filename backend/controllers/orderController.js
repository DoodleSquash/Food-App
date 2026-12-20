import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Stripe from "stripe";

const getStripeClient = () => {
    const key = (process.env.STRIPE_SECRET_KEY || "").trim();
    if (
        !key ||
        !key.startsWith("sk_") ||
        /dummy_key|your_stripe_secret_key|placeholder/i.test(key)
    ) {
        return null;
    }
    return new Stripe(key);
};

// placing user order for frontend
const placeOrder = async (req, res) => {
    const frontend_url = (process.env.FRONTEND_URL || req.headers.origin || "http://localhost:5173").replace(/\/+$/, "");
    const stripe = getStripeClient();

    if (!stripe) {
        return res.status(503).json({
            success: false,
            message: "Stripe is not configured yet. Add a valid STRIPE_SECRET_KEY in .env.",
        });
    }

    let newOrder = null;
    try {
        newOrder = new orderModel({
            userId: req.body.userId,
            items: req.body.items,
            amount: req.body.amount,
            address: req.body.address,
        });
        await newOrder.save();

        const line_items = req.body.items.map((item) => ({
            price_data: {
                currency: "inr",
                product_data: {
                    name: item.name,
                },
                unit_amount: Math.round(item.price * 100 * 80),
            },
            quantity: item.quantity,
        }));

        line_items.push({
            price_data: {
                currency: "inr",
                product_data: {
                    name: "Delivery charges",
                },
                unit_amount: 2 * 100 * 80,
            },
            quantity: 1,
        });

        const session = await stripe.checkout.sessions.create({
            line_items,
            mode: "payment",
            success_url: `${frontend_url}/verify?success=true&orderId=${newOrder._id}`,
            cancel_url: `${frontend_url}/verify?success=false&orderId=${newOrder._id}`,
        });

        await userModel.findByIdAndUpdate(req.body.userId, { cartData: {} });
        res.json({ success: true, session_url: session.url });
    } catch (error) {
        if (newOrder?._id) {
            await orderModel.findByIdAndDelete(newOrder._id).catch(() => {});
        }
        console.log(error);
        res.status(500).json({ success: false, message: "Order failed" });
    }
};

const verifyOrder = async (req, res) => {
    try {
        const { orderId, success } = req.body;
        if (success == "true") {
            await orderModel.findByIdAndUpdate(orderId, { payment: true });
            res.json({ success: true, message: "Paid" });
        } else {
            await orderModel.findByIdAndDelete(orderId);
            res.json({ success: false, message: "Not Paid" });
        }
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

// user orders for frontend
const userOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({ userId: req.body.userId });
        res.json({ success: true, data: orders });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

// Listing orders for admin panel
const listOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({});
        res.json({ success: true, data: orders });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

const updateStatus = async (req, res) => {
    try {
        await orderModel.findByIdAndUpdate(req.body.orderId, { status: req.body.status });
        res.json({ success: true, message: "Updated" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

export { placeOrder, verifyOrder, userOrders, listOrders, updateStatus };

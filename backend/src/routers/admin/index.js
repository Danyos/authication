import { Router } from "express";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import categoryRouter from "./category.js";
import articleRouter from "./article.js";
import userRouter from "./users.js";

const index = Router();

index.use(authMiddleware);

index.use("/categories", categoryRouter);
index.use("/articles", articleRouter);
index.use("/users", userRouter);

index.get("/", (req, res) => {
    res.json({
        message: "Admin dashboard",
        user: req.user,
    });
});

export default index;

import {Router} from 'express';
import {addCategory, deleteCategory, getAllCategories, updateCategory} from "../../controller/categoryController.js";
import {authMiddleware} from "../../middleware/authMiddleware.js";


const categoryRouter = Router();
categoryRouter.use(authMiddleware)

categoryRouter.get("/", getAllCategories)
categoryRouter.post("/", addCategory)
categoryRouter.delete("/:id", deleteCategory);
categoryRouter.put("/:id", updateCategory);


export default categoryRouter;
import { Router, type IRouter } from "express";
import healthRouter from "./health";
import craftyRouter from "./crafty";

const router: IRouter = Router();

router.use(healthRouter);
router.use(craftyRouter);

export default router;

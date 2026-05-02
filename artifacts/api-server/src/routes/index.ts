import { Router, type IRouter } from "express";
import healthRouter from "./health";
import { authRouter } from "./auth";
import { usersRouter } from "./users";
import { departmentsRouter } from "./departments";
import { reportsRouter } from "./reports";
import { logsRouter } from "./logs";
import { dashboardRouter } from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(departmentsRouter);
router.use(reportsRouter);
router.use(logsRouter);
router.use(dashboardRouter);

export default router;

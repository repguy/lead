import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leadsRouter from "./leads";
import searchesRouter from "./searches";
import outreachRouter from "./outreach";
import dashboardRouter from "./dashboard";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/leads", leadsRouter);
router.use("/searches", searchesRouter);
router.use("/outreach", outreachRouter);
router.use("/dashboard", dashboardRouter);
router.use("/settings", settingsRouter);

export default router;

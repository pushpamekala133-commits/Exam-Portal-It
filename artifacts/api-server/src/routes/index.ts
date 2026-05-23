import { Router, type IRouter } from "express";
import healthRouter from "./health";
import candidatesRouter from "./candidates";
import jobsRouter from "./jobs";
import assessmentsRouter from "./assessments";
import questionsRouter from "./questions";
import dashboardRouter from "./dashboard";
import notificationsRouter from "./notifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use(candidatesRouter);
router.use(jobsRouter);
router.use(assessmentsRouter);
router.use(questionsRouter);
router.use(dashboardRouter);
router.use(notificationsRouter);

export default router;

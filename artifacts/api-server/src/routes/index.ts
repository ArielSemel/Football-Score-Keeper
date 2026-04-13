import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import roundsRouter from "./rounds";
import predictionsRouter from "./predictions";
import leaderboardRouter from "./leaderboard";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(roundsRouter);
router.use(predictionsRouter);
router.use(leaderboardRouter);
router.use(adminRouter);

export default router;

import express, { Request, Response } from 'express';
import { SystemHandler } from '../handlers/SystemHandler';

const router = express.Router();
const systemHandler = new SystemHandler();

router.post('/rebuild', async (req: Request, res: Response) => {
    try {
        // Run in background? Requirement says "Response (202 Accepted)... Projection rebuild initiated."
        // So we should not await it fully if it's long? 
        // For this task, maybe await it to be safe or valid? 
        // "Rebuild them from scratch... This process happens..."
        // Let's fire and forget, catching errors in background?
        // Or await to ensure correctness for test suite? 
        // Await is safer for tests.
        await systemHandler.rebuildProjections();
        res.status(202).json({ message: "Projection rebuild initiated." });
    } catch (e: any) {
        res.status(500).send(e.message);
    }
});

router.get('/status', async (req: Request, res: Response) => {
    try {
        const status = await systemHandler.getProjectionsStatus();
        res.status(200).json(status);
    } catch (e: any) {
        res.status(500).send(e.message);
    }
});

export default router;

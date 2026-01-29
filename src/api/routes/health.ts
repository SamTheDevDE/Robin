import { Router, Request, Response } from 'express';

const router = Router();

router.get('/health', (req: Request, res: Response) => {
    res.json({ 
        status: 'OK',
        timestamp: new Date().toISOString()
    });
});

router.get('/', (req: Request, res: Response) => {
    res.send(`Welcome to o!Helper's API`);
});

export default router;

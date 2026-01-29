import express, { Express, Request, Response, NextFunction } from 'express';
import Logger from '../classes/Logger';
import healthRoutes from './routes/health';
import authRoutes from './routes/auth';
import profileRoutes from './routes/profile';
import playsRoutes from './routes/plays';
import beatmapRoutes from './routes/beatmap';
import scoresRoutes from './routes/scores';
import linkRoutes from './routes/link';
import notificationsRoutes from './routes/notifications';
import trackingRoutes from './routes/tracking';
import settingsRoutes from './routes/settings';

const app: Express = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.path}`);
    next();
});

// Routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/plays', playsRoutes);
app.use('/api/beatmap', beatmapRoutes);
app.use('/api/scores', scoresRoutes);
app.use('/api/link', linkRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/settings', settingsRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error('API Error:', err);
    res.status(err.status || 500).json({ 
        error: err.message || 'Internal server error'
    });
});

export function start(logger: Logger) {
    try {
        const port = process.env.API_PORT || 8000;
        app.listen(port, () => {
            logger.info(`🚀 API server running on port ${port}`);
        });
    } catch (error) {
        const logger = Logger.getInstance();
        logger.error("Failed to start API server:", error);
        process.exit(1);
    }
}

export default app;


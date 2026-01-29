import { Router, Request, Response } from 'express';
import axios from 'axios';
import Logger from "../../classes/Logger";
import Database from '../../classes/Database';

const logger = Logger.getInstance();
const prisma = new Database(logger).getClient();

if (!prisma) {
    logger.error("Prisma client is not initialized.");
    throw new Error("Prisma client is not initialized.");
}

const router = Router();

const OSU_CLIENT_ID = process.env.OSU_CLIENT_ID || '';
const OSU_CLIENT_SECRET = process.env.OSU_CLIENT_SECRET || '';
const OSU_REDIRECT_URI = process.env.OSU_REDIRECT_URI || 'http://localhost:8000/api/auth/callback';



/**
 * GET /api/auth/login
 * Initiates osu! OAuth flow
 */
router.get('/login', (req: Request, res: Response) => {
    const { userId } = req.query;
    
    if (!userId || typeof userId !== 'string') {
        return res.status(400).json({ error: 'Missing userId parameter' });
    }
    
    const authUrl = 'https://osu.ppy.sh/oauth/authorize';
    const params = new URLSearchParams({
        client_id: OSU_CLIENT_ID,
        redirect_uri: OSU_REDIRECT_URI,
        response_type: 'code',
        scope: 'identify',
        state: userId
    });
    
    res.redirect(`${authUrl}?${params.toString()}`);
});

/**
 * GET /api/auth/callback
 * OAuth callback handler - exchanges code for tokens and updates user in database
 */
router.get('/callback', async (req: Request, res: Response) => {
    const { code, error, state } = req.query;

    if (error) {
        logger.error(`osu! OAuth error: ${error}`);
        return res.status(400).send(getErrorPage('Authentication Failed', `Error: ${error}`));
    }

    if (!code || typeof code !== 'string') {
        return res.status(400).send(getErrorPage('No Authorization Code', 'Missing authorization code'));
    }

    try {
        logger.info(`Starting OAuth flow for user: ${state}`);

        // Step 1: Exchange code for access token
        const params = new URLSearchParams({
            client_id: OSU_CLIENT_ID,
            client_secret: OSU_CLIENT_SECRET,
            code: code,
            grant_type: 'authorization_code',
            redirect_uri: OSU_REDIRECT_URI
        });

        const tokenResponse = await axios.post('https://osu.ppy.sh/oauth/token', params.toString(), {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        const { access_token, refresh_token, expires_in } = tokenResponse.data;
        logger.info('OAuth token received');

        // Step 2: Get osu! user info
        const userResponse = await axios.get('https://osu.ppy.sh/api/v2/me', {
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Accept': 'application/json'
            }
        });

        const osuUser = userResponse.data;
        logger.info(`osu! user info retrieved: ${osuUser.username}`);

        // Step 3: Update database with Prisma
        if (state && typeof state === 'string') {
            const expiryDate = new Date(Date.now() + expires_in * 1000);

            const updatedUser = await prisma.user.upsert({
                where: { id: state },
                update: {
                    osuId: osuUser.id.toString(),
                    osuUsername: osuUser.username,
                    osuAccessToken: access_token,
                    osuRefreshToken: refresh_token,
                    osuTokenExpiry: expiryDate,
                    linkedAt: new Date()
                },
                create: {
                    id: state,
                    username: osuUser.username,
                    osuId: osuUser.id.toString(),
                    osuUsername: osuUser.username,
                    osuAccessToken: access_token,
                    osuRefreshToken: refresh_token,
                    osuTokenExpiry: expiryDate,
                    linkedAt: new Date(),
                    roles: ['USER']
                }
            });

            logger.info(`Database updated for user: ${state}`);
        }

        // Success page
        return res.send(getSuccessPage(osuUser));

    } catch (error: any) {
        logger.error(`OAuth failed: ${error.message}`);
        
        const errorMsg = error.response?.data?.error || 'Failed to authenticate with osu!';
        const errorDesc = error.response?.data?.error_description || error.message;
        return res.status(500).send(getErrorPage('Authentication Error', errorMsg, errorDesc));
    }
});

/**
 * Helper function to generate success page HTML
 */
function getSuccessPage(osuUser: any): string {
    return `
        <html>
            <head>
                <style>
                    body {
                        font-family: 'Segoe UI', Arial, sans-serif;
                        background: #000;
                        color: #fff;
                        margin: 0;
                        padding: 0;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        min-height: 100vh;
                    }
                    .container {
                        text-align: center;
                        padding: 40px;
                    }
                    .avatar {
                        width: 100px;
                        height: 100px;
                        border-radius: 50%;
                        margin: 20px auto;
                    }
                    h1 { 
                        font-size: 32px;
                        margin: 20px 0 10px 0;
                        font-weight: 300;
                    }
                    .username { 
                        font-size: 24px; 
                        margin: 10px 0 30px 0;
                        opacity: 0.7;
                    }
                    .info {
                        opacity: 0.5;
                        font-size: 14px;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <img class="avatar" src="${osuUser.avatar_url}" alt="Avatar">
                    <h1>Account Linked</h1>
                    <div class="username">${osuUser.username}</div>
                    <div class="info">You can close this window now</div>
                </div>
            </body>
        </html>
    `;
}

/**
 * Helper function to generate error page HTML
 */
function getErrorPage(title: string, message: string, description: string = ''): string {
    return `
        <html>
            <head>
                <style>
                    body {
                        font-family: 'Segoe UI', Arial, sans-serif;
                        background: #000;
                        color: #fff;
                        margin: 0;
                        padding: 0;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        min-height: 100vh;
                    }
                    .container {
                        text-align: center;
                        padding: 40px;
                        max-width: 500px;
                    }
                    h1 { 
                        font-size: 32px;
                        margin: 20px 0;
                        font-weight: 300;
                    }
                    .message {
                        font-size: 16px;
                        margin: 20px 0;
                        opacity: 0.7;
                    }
                    .description {
                        opacity: 0.5;
                        font-size: 12px;
                        margin: 20px 0;
                        word-break: break-all;
                    }
                    .info {
                        opacity: 0.5;
                        font-size: 14px;
                        margin-top: 40px;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <h1>${title}</h1>
                    <div class="message">${message}</div>
                    ${description ? `<div class="description">${description}</div>` : ''}
                    <div class="info">You can close this window</div>
                </div>
            </body>
        </html>
    `;
}

export default router;

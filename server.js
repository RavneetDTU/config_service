import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import logger from './src/utils/logger.js';
import { updateConfig, getRestaurantDetails, addQuestion, deleteQuestion } from './src/utils/config.js';
import './src/config/firebase.js';

dotenv.config();

const PORT = process.env.PORT || 9004;
const app  = express();

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.json());
app.use(cors({ origin: '*', credentials: true }));

app.get('/', (req, res) => res.json({ service: 'config-service', status: 'running', port: PORT }));

// ── PUBLIC ENDPOINTS (Dashboard) ─────────────────────────────────────────────

app.get('/api/restaurant/:id/details', async (req, res) => {
    try {
        const details = await getRestaurantDetails(req.params.id);
        res.status(200).json(details);
    } catch (error) {
        if (error.message.includes('Restaurant not found')) return res.status(404).json({ error: error.message });
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.post('/api/update-config', async (req, res) => {
    try {
        const updatedConfig = await updateConfig(req.body);
        res.status(200).json({ message: 'Configuration updated successfully', config: updatedConfig });
    } catch (error) {
        if (error.message.includes('Invalid restaurantId') || error.message.includes('Missing required field')) {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.post('/api/question/add', async (req, res) => {
    try {
        const { restaurantId, question } = req.body;
        if (!restaurantId) return res.status(400).json({ error: 'Missing required field: restaurantId' });
        if (!question || typeof question !== 'object') return res.status(400).json({ error: 'Invalid field: question must be an object' });
        const updatedRestaurant = await addQuestion(restaurantId, question);
        res.status(200).json({ message: 'Question added successfully', questionFlow: updatedRestaurant.questionFlow });
    } catch (error) {
        if (error.message.startsWith('Missing') || error.message.startsWith('Invalid')) return res.status(400).json({ error: error.message });
        if (error.message.includes('Restaurant not found')) return res.status(404).json({ error: error.message });
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.delete('/api/question/delete', async (req, res) => {
    try {
        const { restaurantId, questionId } = req.body;
        if (!restaurantId) return res.status(400).json({ error: 'Missing required field: restaurantId' });
        if (!questionId)   return res.status(400).json({ error: 'Missing required field: questionId' });
        const updatedRestaurant = await deleteQuestion(restaurantId, questionId);
        res.status(200).json({ message: 'Question deleted successfully', questionFlow: updatedRestaurant.questionFlow });
    } catch (error) {
        if (error.message.startsWith('Missing')) return res.status(400).json({ error: error.message });
        if (error.message.includes('Restaurant not found') || error.message.startsWith('NOT_FOUND')) return res.status(404).json({ error: error.message });
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// ── INTERNAL ENDPOINT (called by call-service and booking-service) ────────────
app.get('/internal/restaurant/:restaurantId', async (req, res) => {
    try {
        const details = await getRestaurantDetails(req.params.restaurantId);
        res.status(200).json(details);
    } catch (error) {
        if (error.message.includes('Restaurant not found')) return res.status(404).json({ error: error.message });
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.listen(PORT, () => logger.info(`✅ config-service running on port ${PORT}`));

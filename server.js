import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import checkoutHandler from './api/checkout.js';

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/checkout', (req, res) => checkoutHandler(req, res));

const PORT = 3001;
app.listen(PORT, () => console.log(`API server running on http://localhost:${PORT}`));

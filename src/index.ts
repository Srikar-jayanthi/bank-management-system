import express from 'express';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import cors from 'cors';
import accountRoutes from './routes/accountRoutes';

dotenv.config();

const app = express();
const port = process.env.API_PORT || 8080;

app.use(cors());
app.use(bodyParser.json());

app.use('/api/accounts', accountRoutes);

app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});

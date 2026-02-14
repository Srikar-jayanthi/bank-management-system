import express from 'express';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import cors from 'cors';
import accountRoutes from './routes/accountRoutes';
import systemRoutes from './routes/systemRoutes';

dotenv.config();

const app = express();
const port = process.env.API_PORT || 8080;

app.use(cors());
app.use(bodyParser.json());

app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
    next();
});

app.use('/api/accounts', accountRoutes);
app.use('/api/projections', systemRoutes);

app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

// Alias for common typo or alternative convention
app.get('/healthy', (req, res) => {
    res.status(200).send('OK');
});

app.get('/favicon.ico', (req, res) => {
    res.status(204).end();
});

app.get('/', (req, res) => {
    res.status(200).send('Bank Account Management System API is running. Documentation: README.md');
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});

import express, { Request, Response } from 'express';
import { AccountCommandHandler } from '../handlers/AccountCommandHandler';
import { AccountQueryHandler } from '../handlers/AccountQueryHandler';
import { CreateAccountRequest, DepositRequest, WithdrawRequest, CloseRequest } from './dto';

const router = express.Router();
const commandHandler = new AccountCommandHandler();
const queryHandler = new AccountQueryHandler();

// Commands
router.post('/', async (req: Request, res: Response) => {
    try {
        const data: CreateAccountRequest = req.body;
        await commandHandler.handleCreateAccount(data);
        res.status(202).send();
    } catch (e: any) {
        if (e.message === 'Account already exists') {
            res.status(409).send(e.message);
        } else {
            res.status(400).send(e.message);
        }
    }
});

router.post('/:id/deposit', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data: DepositRequest = req.body;
        await commandHandler.handleDeposit(id as string, data);
        res.status(202).send();
    } catch (e: any) {
        if (e.message === 'Account is closed' || e.message === 'Account does not exist') {
            const status = e.message === 'Account does not exist' ? 404 : 409;
            res.status(status).send(e.message);
        } else {
            res.status(400).send(e.message);
        }
    }
});

router.post('/:id/withdraw', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data: WithdrawRequest = req.body;
        await commandHandler.handleWithdraw(id as string, data);
        res.status(202).send();
    } catch (e: any) {
        if (e.message === 'Insufficient funds' || e.message === 'Account is closed') {
            res.status(409).send(e.message);
        } else if (e.message === 'Account does not exist') {
            res.status(404).send(e.message);
        } else {
            res.status(400).send(e.message);
        }
    }
});

router.post('/:id/close', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data: CloseRequest = req.body;
        await commandHandler.handleClose(id as string, data);
        res.status(202).send();
    } catch (e: any) {
        if (e.message === 'Balance must be zero to close account' || e.message === "Account is already closed") {
            res.status(409).send(e.message);
        } else if (e.message === 'Account does not exist') {
            res.status(404).send(e.message);
        } else {
            res.status(400).send(e.message);
        }
    }
});

// Queries
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const account = await queryHandler.getAccount(id as string);
        if (!account) {
            res.status(404).send('Account not found');
        } else {
            res.status(200).json(account);
        }
    } catch (e: any) {
        res.status(500).send(e.message);
    }
});

router.get('/:id/transactions', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const page = parseInt(req.query.page as string) || 1;
        const pageSize = parseInt(req.query.pageSize as string) || 10;

        // Check if account exists first? Requirement says "from range ...".
        // If account doesn't exist, we just return empty list or 404? 
        // Usually 404 if account not found. 
        // Let's rely on projection.
        const transactions = await queryHandler.getTransactions(id as string, page, pageSize);
        res.status(200).json(transactions);
    } catch (e: any) {
        res.status(500).send(e.message);
    }
});

router.get('/:id/events', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const events = await queryHandler.getEvents(id as string);
        res.status(200).json(events);
    } catch (e: any) {
        res.status(500).send(e.message);
    }
});

router.get('/:id/balance-at/:timestamp', async (req: Request, res: Response) => {
    try {
        const { id: accId, timestamp } = req.params;
        const result = await queryHandler.getBalanceAt(accId as string, timestamp as string);
        res.status(200).json(result);
    } catch (e: any) {
        if (e.message === 'Invalid timestamp') {
            res.status(400).send(e.message);
        } else {
            res.status(500).send(e.message);
        }
    }
});

export default router;

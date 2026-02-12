import express, { Request, Response } from 'express';
import { AccountCommandHandler } from '../handlers/AccountCommandHandler';
import { CreateAccountRequest, DepositRequest, WithdrawRequest, CloseRequest } from './dto';

const router = express.Router();
const commandHandler = new AccountCommandHandler();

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
        await commandHandler.handleDeposit(id, data);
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
        await commandHandler.handleWithdraw(id, data);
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
        await commandHandler.handleClose(id, data);
        res.status(202).send();
    } catch (e: any) {
        if (e.message === 'Balance must be zero to close account' || e.message === 'Account is already closed') {
            res.status(409).send(e.message);
        } else if (e.message === 'Account does not exist') {
            res.status(404).send(e.message);
        } else {
            res.status(400).send(e.message);
        }
    }
});

export default router;

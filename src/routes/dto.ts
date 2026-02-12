export interface CreateAccountRequest {
    accountId: string;
    ownerName: string;
    initialBalance: number;
    currency: string;
}

export interface DepositRequest {
    amount: number;
    description: string;
    transactionId: string;
}

export interface WithdrawRequest {
    amount: number;
    description: string;
    transactionId: string;
}

export interface CloseRequest {
    reason: string;
}

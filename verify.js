const http = require('http');
const assert = require('assert');

// Test Data
const ACCOUNT_ID = 'acc-test-' + Date.now();
const OWNER_NAME = 'Test User';
const BASE_URL = 'http://localhost:8080/api';

const request = (method, path, body = null) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 8080,
            path: '/api' + path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = data ? JSON.parse(data) : {};
                    resolve({ status: res.statusCode, body: parsed });
                } catch (e) {
                    resolve({ status: res.statusCode, body: data });
                }
            });
        });

        req.on('error', reject);
        if (body) {
            req.write(JSON.stringify(body));
        }
        req.end();
    });
};

const runTests = async () => {
    console.log('Starting verification tests...');

    try {
        // 1. Create Account
        console.log(`1. Create Account (${ACCOUNT_ID})...`);
        const createRes = await request('POST', '/accounts', {
            accountId: ACCOUNT_ID,
            ownerName: OWNER_NAME,
            initialBalance: 0,
            currency: 'USD'
        });
        assert.strictEqual(createRes.status, 202, 'Create Account failed');
        console.log('   PASS');

        // 2. Deposit Money
        console.log('2. Deposit Money (100.50)...');
        const depositRes = await request('POST', `/accounts/${ACCOUNT_ID}/deposit`, {
            amount: 100.50,
            description: 'Initial Deposit',
            transactionId: 'txn-1'
        });
        assert.strictEqual(depositRes.status, 202, 'Deposit failed');
        console.log('   PASS');

        // 3. Withdraw Money
        console.log('3. Withdraw Money (50.00)...');
        const withdrawRes = await request('POST', `/accounts/${ACCOUNT_ID}/withdraw`, {
            amount: 50.00,
            description: 'Withdrawal',
            transactionId: 'txn-2'
        });
        assert.strictEqual(withdrawRes.status, 202, 'Withdraw failed');
        console.log('   PASS');

        // 4. Withdrawal Fail (Insufficient Funds)
        console.log('4. Withdraw Money Fail (200.00)...');
        const withdrawFailRes = await request('POST', `/accounts/${ACCOUNT_ID}/withdraw`, {
            amount: 200.00,
            description: 'Bad Withdrawal',
            transactionId: 'txn-3'
        });
        assert.strictEqual(withdrawFailRes.status, 409, 'Withdraw should fail but succeeded');
        console.log('   PASS');

        // Allow some time for projections
        await new Promise(r => setTimeout(r, 1000));

        // 5. Get Account
        console.log('5. Get Account State...');
        const getRes = await request('GET', `/accounts/${ACCOUNT_ID}`);
        assert.strictEqual(getRes.status, 200, 'Get Account failed');
        assert.strictEqual(getRes.body.balance, 50.50, 'Incorrect balance');
        console.log('   PASS');

        // 6. Get Transactions
        console.log('6. Get Transactions...');
        const txRes = await request('GET', `/accounts/${ACCOUNT_ID}/transactions`);
        assert.strictEqual(txRes.status, 200, 'Get Transactions failed');
        assert.strictEqual(txRes.body.totalCount, 2, 'Incorrect transaction count');
        console.log('   PASS');

        // 7. Get Events
        console.log('7. Get Events...');
        const eventsRes = await request('GET', `/accounts/${ACCOUNT_ID}/events`);
        assert.strictEqual(eventsRes.status, 200, 'Get Events failed');
        assert.strictEqual(eventsRes.body.length, 3, 'Incorrect event count (Created, Deposited, Withdrawn)');
        console.log('   PASS');

        // 8. Snapshotting Trigger (50 events)
        console.log('8. Snapshotting Trigger (Generating 50 events)...');
        for (let i = 0; i < 50; i++) {
            await request('POST', `/accounts/${ACCOUNT_ID}/deposit`, {
                amount: 1.00,
                description: `Snapshot event ${i}`,
                transactionId: `snap-${i}`
            });
        }
        await new Promise(r => setTimeout(r, 2000)); // Wait for snapshots

        // Final Balance Check
        const finalRes = await request('GET', `/accounts/${ACCOUNT_ID}`);
        assert.strictEqual(finalRes.body.balance, 100.50, 'Final balance check failed');
        console.log('   PASS');

        // 9. Close Account (Fail - Balance > 0)
        console.log('9. Close Account Fail...');
        const closeFailRes = await request('POST', `/accounts/${ACCOUNT_ID}/close`, { reason: 'Test' });
        assert.strictEqual(closeFailRes.status, 409, 'Close Account should fail');
        console.log('   PASS');

        // 10. Withdraw All
        console.log('10. Withdraw All...');
        await request('POST', `/accounts/${ACCOUNT_ID}/withdraw`, {
            amount: 100.50,
            description: 'Closing Withdrawal',
            transactionId: 'txn-close'
        });

        // 11. Close Account (Success)
        console.log('11. Close Account Success...');
        const closeRes = await request('POST', `/accounts/${ACCOUNT_ID}/close`, { reason: 'Test' });
        assert.strictEqual(closeRes.status, 202, 'Close Account failed');
        console.log('   PASS');

        console.log('All tests passed!');
    } catch (e) {
        console.error('Test Failed:', e.message);
        if (e.expected) console.error(`Expected: ${e.expected}, Actual: ${e.actual}`);
        process.exit(1);
    }
};

runTests();

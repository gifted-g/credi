require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bodyParser = require('body-parser');

const genericErrorCapturer = require('./middleware/genericErrorCapturer');
const routes = require('./routes/authentication');

const backOfficeAuthRoutes = require('./routes/backoffice/Authentication');
const backOfficeUserRoutes = require('./routes/backoffice/users');
const backofficePortalRoutes = require('./routes/backoffice/portal');
const backofficeKpiRoutes = require('./routes/backoffice/kpi');
const backofficeLedgerRoutes = require('./routes/backoffice/ledger');

const transactionRoutes = require('./routes/transaction_routes');
const customerRoutes = require('./routes/customer_route');
const customerAppRoutes = require('./routes/customer_app_routes');

const { createDBHandShake } = require('./db/database');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
}));

// routes
app.use('/api/v1/customer-facer', customerAppRoutes);
app.use('/api/v1/auth', routes);
app.use('/api/v1/backoffice/auth', backOfficeAuthRoutes);
app.use('/api/v1/backoffice/user', backOfficeUserRoutes);
app.use('/api/v1/backoffice/portal', backofficePortalRoutes);
app.use('/api/v1/backoffice/kpi', backofficeKpiRoutes);
app.use('/api/v1/backoffice/ledger', backofficeLedgerRoutes);
app.use('/api/v1/customers', customerRoutes);
app.use('/api/v1/transactions', transactionRoutes);

app.get('/', (req, res) => res.send('Hello World'));
app.get('/health', (req, res) => res.send('OK'));

// ❗ ERROR HANDLER LAST
app.use(genericErrorCapturer);

app.listen(3091, () => {
    console.log('Server is running on port 3091');
    createDBHandShake();
});
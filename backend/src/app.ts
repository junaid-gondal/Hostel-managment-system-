import express from 'express';
import { loadEnv } from './config/env';
import routes from './routes';
import { errorHandler } from './middleware/error.middleware';

loadEnv();

const app = express();

app.use(express.json());
app.use('/api', routes);
app.use(errorHandler);

export default app;

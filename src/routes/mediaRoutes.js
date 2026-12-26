import { Router } from 'express';
import { sendFromDatabase } from '../services/databaseStorage.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export default Router().get('/:name', asyncHandler(sendFromDatabase));

import express from 'express';
import { getThemes, getRules, getRule, deleteRuleById, saveRule } from '../controllers/ruleController.js';

const router = express.Router();

// 主题相关路由
router.get('/themes', getThemes);

// 规则相关路由
router.get('/rules', getRules);
router.get('/rules/:id', getRule);
router.delete('/rules/:id', deleteRuleById);
router.post('/rules', saveRule);

export default router; 
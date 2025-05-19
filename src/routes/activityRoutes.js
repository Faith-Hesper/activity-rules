import express from 'express';
import { getAllActivities, getActivityById, getActivitiesByTheme } from '../controllers/activityController.js';

const router = express.Router();

// 获取所有活动主题文件
router.get('/', async (req, res) => {
  try {
    const activities = await getAllActivities();
    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 按主题查询活动
router.get('/theme/:theme', async (req, res) => {
  try {
    const activities = await getActivitiesByTheme(req.params.theme);
    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 按ID查询单个活动
router.get('/:id', async (req, res) => {
  try {
    const activity = await getActivityById(req.params.id);
    if (!activity) {
      return res.status(404).json({ error: '未找到该活动' });
    }
    res.json(activity);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
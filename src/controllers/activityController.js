import path from 'path';
import fsAlias from 'fs';
import fs from 'fs/promises';
import { config } from '../config/index.js';

const activitiesDir = config.activitiesDir;
const jsonPath = config.activityType;

export function getActivityTypeMap() {
  try {
      const fileContent = fsAlias.readFileSync(jsonPath, 'utf-8')
      const originalMap = JSON.parse(fileContent)

      return Object.entries(originalMap).reduce((acc, [key, value]) => {
          acc[value] = key
          return acc
      }, {})
  } catch (error) {
      console.error('读取活动类型映射文件失败:', error)
      return {}
  }
}

export function mapActivityType(type) {
  const typeMap = getActivityTypeMap()
  // console.log(typeMap);
  return typeMap[String(type)] || '无对应模块'
}

export async function getAllActivities() {
  try {
    const files = await fs.readdir(activitiesDir);
    const activities = await Promise.all(
      files.filter(f => f.endsWith('.json')).map(async file => {
        const content = await fs.readFile(path.join(activitiesDir, file), 'utf8');
        const data = JSON.parse(content);
      data.activities = data.activities.map(a => ({
        ...a,
        activityType: mapActivityType(a.type)
      }));
      return data;
      })
    );
    return activities;
  } catch (error) {
    throw new Error(`读取活动数据失败: ${error.message}`);
  }
}

export async function getActivityById(id) {
  try {
    const files = await fs.readdir(activitiesDir);
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const content = await fs.readFile(path.join(activitiesDir, file), 'utf8');
        const activityData = JSON.parse(content);
        if (activityData.activities.some(a => a.id === id)) {
          const found = activityData.activities.find(a => a.id === id);
          return {
            ...found,
            activityType: mapActivityType(found.type)
          };
        }
      }
    }
    return null;
  } catch (error) {
    throw new Error(`查找活动失败: ${error.message}`);
  }
}

export async function getActivitiesByTheme(theme) {
  try {
    const files = await fs.readdir(activitiesDir);
    const targetFile = files.find(f => f === `${theme}.json`);
    
    if (!targetFile) return [];
    
    const content = await fs.readFile(path.join(activitiesDir, targetFile), 'utf8');
    return JSON.parse(content).activities;
  } catch (error) {
    throw new Error(`按主题查询活动失败: ${error.message}`);
  }
}
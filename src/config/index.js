import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const config = {
    port: 3000,
    rulesDir: path.join(__dirname, '../../rules'),
    activityType: path.join(__dirname, '../../activity/activityType.json'),
    activitiesDir: path.join(__dirname, '../../activity/detail'),
    defaultTheme: '未分类',
    defaultStyle: 'default'
};
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import ruleRoutes from './routes/ruleRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import { config } from './config/index.js';
import { initThemeFilenameMap } from './utils/themeUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 创建规则库目录
if (!fs.existsSync(config.rulesDir)) {
    fs.mkdirSync(config.rulesDir, { recursive: true });
}

// 初始化主题映射
initThemeFilenameMap(config.rulesDir);

// 中间件
app.use(express.static('public'));
app.use(express.text({ type: 'text/*' }));
app.use(express.json());

// API 路由
app.use('/api', ruleRoutes);
app.use('/api/activities', activityRoutes);

// 转换接口
app.post('/convert', (req, res) => {
    try {
        const style = req.headers['x-rule-style'] || config.defaultStyle;
        res.send(htmlTemplate(req.body, style));
    } catch (error) {
        res.status(500).send('处理失败：' + error.message);
    }
});

// 响应式移动端模板
function htmlTemplate(content, style = 'default') {
    return content.trim().split('\n').map((line, index) => {
        const indentLevel = Math.min(2, Math.floor(index / 3));
        
        if (line.trim().startsWith('*')) {
            return `<div class="rule-item ${style}"${indent}>${line.replace('*', '').replace(/\n/g, '<br/>')}</div>`;
        } else {
            return `<p class="${style}">${line.replace(/\n/g, '<br/>')}</p>`;
        }
    }).join('\n');
}

export default app;
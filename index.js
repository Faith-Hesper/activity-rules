import express from 'express';
import clipboardy from 'clipboardy';
import { watch } from 'chokidar';
import open from 'open';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import pinyin from "pinyin";

const app = express();
const port = 3000;

// 获取当前文件目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 创建规则库目录
const rulesDir = path.join(__dirname, 'rules');
if (!fs.existsSync(rulesDir)) {
    fs.mkdirSync(rulesDir, { recursive: true });
}

// 主题文件名映射缓存
const themeFilenameMap = new Map();

// 添加静态文件中间件
app.use(express.static('public'));
// 解析文本请求体
app.use(express.text({ type: 'text/*' }));
// 解析JSON请求体
app.use(express.json());

// 响应式移动端模板
const htmlTemplate = (content, style = 'default') => content.trim().split('\n').map((line, index) => {
    // 检测行数确定缩进级别
    const indentLevel = Math.min(2, Math.floor(index / 3)); // 根据行号添加缩进
    // const indent = indentLevel > 0 ? ' style="margin-left:' + (indentLevel * 20) + 'px;"' : '';
    
    if (line.trim().startsWith('*')) {
        return `<div class="rule-item ${style}"${indent}>${line.replace('*', '').replace(/\n/g, '<br/>')}</div>`;
    } else {
        return `<p class="${style}">${line.replace(/\n/g, '<br/>')}</p>`;
    }
}).join('\n');

// 为主题生成稳定的文件名
function generateThemeFilename(theme) {
    // 生成主题的哈希值作为文件名的一部分，确保稳定性
    const hash = crypto.createHash('md5').update(theme).digest('hex').substring(0, 8);
    
    // 对于非中文内容，添加简化的主题名作为前缀
    console.log(pinyin);
    let prefix = '';
    if (!/[\u4e00-\u9fa5]/.test(theme)) {
        prefix = theme
            .toLowerCase()
            .replace(/[^\w]/g, '_') // 替换非字母数字为下划线
            .replace(/\s+/g, '_')   // 替换空格为下划线
            .substring(0, 10);      // 限制长度
        
        if (prefix) {
            prefix += '_';
        }
    }
    
    return `${prefix}${hash}`;
}

// 初始化主题文件名映射
function initThemeFilenameMap() {
    try {
        if (!fs.existsSync(rulesDir)) return;
        
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        
        for (const file of files) {
            try {
                const data = fs.readFileSync(path.join(rulesDir, file), 'utf8');
                const themeData = JSON.parse(data);
                
                if (themeData.theme) {
                    // 记录主题到文件名的映射
                    themeFilenameMap.set(themeData.theme, file.replace('.json', ''));
                }
            } catch (error) {
                console.error(`初始化主题映射时读取文件错误: ${error.message}`);
            }
        }
        
        console.log(`已加载 ${themeFilenameMap.size} 个主题的文件名映射`);
    } catch (error) {
        console.error('初始化主题映射失败:', error);
    }
}

// 获取主题文件路径
function getThemeFilePath(theme) {
    const themeKey = theme || '未分类';
    
    // 检查是否有现有的文件名映射
    if (!themeFilenameMap.has(themeKey)) {
        // 生成新的文件名并保存到映射中
        themeFilenameMap.set(themeKey, generateThemeFilename(themeKey));
    }
    
    const filename = themeFilenameMap.get(themeKey);
    return path.join(rulesDir, `${filename}.json`);
}

// 获取或创建主题规则文件
function getThemeRules(theme) {
    const filePath = getThemeFilePath(theme);
    if (fs.existsSync(filePath)) {
        try {
            const data = fs.readFileSync(filePath, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            console.error(`读取主题文件错误: ${error.message}`);
            return { theme, rules: [] };
        }
    }
    return { theme, rules: [] };
}

// 保存主题规则
function saveThemeRules(theme, themeData) {
    const filePath = getThemeFilePath(theme);
    fs.writeFileSync(filePath, JSON.stringify(themeData, null, 2), 'utf8');
}

// 初始化主题映射
initThemeFilenameMap();

// 获取所有主题
app.get('/api/themes', (req, res) => {
    try {
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        const themes = [];
        
        files.forEach(file => {
            try {
                const data = fs.readFileSync(path.join(rulesDir, file), 'utf8');
                const themeData = JSON.parse(data);
                if (themeData.theme && !themes.includes(themeData.theme)) {
                    themes.push(themeData.theme);
                }
            } catch (error) {
                console.error(`读取主题文件错误: ${error.message}`);
            }
        });
        
        res.json(themes);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 启动web服务器
// 新增转换接口
app.post('/convert', (req, res) => {
    try {
        const style = req.headers['x-rule-style'] || 'default';
        res.send(htmlTemplate(req.body, style));
    } catch (error) {
        res.status(500).send('处理失败：' + error.message);
    }
});

// 保存规则到库
app.post('/api/rules', (req, res) => {
    try {
        const { title, theme, content, style } = req.body;
        if (!title || !content) {
            return res.status(400).json({ error: '标题和内容不能为空' });
        }

        const themeValue = theme || '未分类';
        const themeData = getThemeRules(themeValue);
        
        // 查找是否已存在相同主题和标题的规则
        const existingRuleIndex = themeData.rules.findIndex(rule => rule.title === title);
        
        const html = htmlTemplate(content, style);
        
        if (existingRuleIndex !== -1) {
            // 更新已存在的规则
            themeData.rules[existingRuleIndex] = {
                ...themeData.rules[existingRuleIndex],
                content,
                html,
                style: style || 'default',
                updatedAt: new Date().toISOString()
            };
            
            saveThemeRules(themeValue, themeData);
            
            res.status(200).json({ 
                ...themeData.rules[existingRuleIndex], 
                theme: themeValue,
                updated: true 
            });
        } else {
            // 创建新规则
            const id = Date.now().toString();
            const rule = {
                id,
                title,
                content,
                html,
                style: style || 'default',
                createdAt: new Date().toISOString()
            };
            
            themeData.rules.push(rule);
            saveThemeRules(themeValue, themeData);

            res.status(201).json({ ...rule, theme: themeValue });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 获取所有规则
app.get('/api/rules', (req, res) => {
    try {
        const { theme } = req.query;
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        let allRules = [];
        
        files.forEach(file => {
            try {
                const data = fs.readFileSync(path.join(rulesDir, file), 'utf8');
                const themeData = JSON.parse(data);
                
                // 为每个规则添加主题属性
                const rulesWithTheme = themeData.rules.map(rule => ({
                    ...rule,
                    theme: themeData.theme
                }));
                
                if (theme) {
                    // 如果指定了主题，只返回该主题的规则
                    if (themeData.theme === theme) {
                        allRules = allRules.concat(rulesWithTheme);
                    }
                } else {
                    allRules = allRules.concat(rulesWithTheme);
                }
            } catch (error) {
                console.error(`读取主题文件错误: ${error.message}`);
            }
        });
        
        // 按创建时间倒序排序
        allRules.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        res.json(allRules);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 获取单个规则
app.get('/api/rules/:id', (req, res) => {
    try {
        const { id } = req.params;
        let rule = null;
        
        // 遍历所有主题文件查找规则
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        
        for (const file of files) {
            try {
                const data = fs.readFileSync(path.join(rulesDir, file), 'utf8');
                const themeData = JSON.parse(data);
                
                const foundRule = themeData.rules.find(r => r.id === id);
                if (foundRule) {
                    rule = { ...foundRule, theme: themeData.theme };
                    break;
                }
            } catch (error) {
                console.error(`读取主题文件错误: ${error.message}`);
            }
        }
        
        if (!rule) {
            return res.status(404).json({ error: '未找到该规则' });
        }
        
        res.json(rule);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 删除规则
app.delete('/api/rules/:id', (req, res) => {
    try {
        const { id } = req.params;
        let ruleFound = false;
        
        // 遍历所有主题文件查找规则
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        
        for (const file of files) {
            try {
                const filePath = path.join(rulesDir, file);
                const data = fs.readFileSync(filePath, 'utf8');
                const themeData = JSON.parse(data);
                
                const ruleIndex = themeData.rules.findIndex(r => r.id === id);
                if (ruleIndex !== -1) {
                    // 找到规则，从主题数据中删除
                    themeData.rules.splice(ruleIndex, 1);
                    ruleFound = true;
                    
                    // 如果主题没有规则了，删除主题文件，否则更新主题文件
                    if (themeData.rules.length === 0) {
                        fs.unlinkSync(filePath);
                        // 从映射中移除
                        themeFilenameMap.delete(themeData.theme);
                    } else {
                        fs.writeFileSync(filePath, JSON.stringify(themeData, null, 2), 'utf8');
                    }
                    break;
                }
            } catch (error) {
                console.error(`处理主题文件错误: ${error.message}`);
            }
        }
        
        if (!ruleFound) {
            return res.status(404).json({ error: '未找到该规则' });
        }
        
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 保留原有剪贴板功能
app.get('/', (req, res) => {
    try {
        const clipboardContent = clipboardy.readSync();
        res.send(htmlTemplate(clipboardContent));
    } catch (error) {
        res.send(htmlTemplate('请复制活动规则文本到剪贴板'));
    }
});

app.listen(port, () => {
    console.log(`服务已启动，请访问 http://localhost:${port}`);
    // 自动打开浏览器
    open(`http://localhost:${port}`);
});

// 监听剪贴板变化
watch('clipboard', {
    persistent: true,
    ignoreInitial: true,
    interval: 1000
}).on('all', () => {
    console.log('剪贴板内容已更新，请刷新浏览器查看最新版本');
});
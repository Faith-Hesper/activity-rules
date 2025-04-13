import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

// 获取当前文件目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 规则库目录
const rulesDir = path.join(__dirname, 'rules');

// 为主题生成稳定的文件名
function generateThemeFilename(theme) {
    // 生成主题的哈希值作为文件名的一部分，确保稳定性
    const hash = crypto.createHash('md5').update(theme).digest('hex').substring(0, 8);
    
    // 对于非中文内容，添加简化的主题名作为前缀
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

// 迁移旧规则到新格式
async function migrateRules() {
    try {
        if (!fs.existsSync(rulesDir)) {
            console.log('规则目录不存在，无需迁移');
            return;
        }

        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        console.log(`找到 ${files.length} 个规则文件，开始迁移...`);

        // 按主题分组规则
        const themeMap = new Map();
        // 主题到文件名的映射
        const themeFilenameMap = new Map();

        // 读取所有规则文件
        for (const file of files) {
            try {
                const filePath = path.join(rulesDir, file);
                const data = fs.readFileSync(filePath, 'utf8');
                const rule = JSON.parse(data);

                // 已经是主题文件格式，记录主题到文件名的映射
                if (rule.rules && Array.isArray(rule.rules)) {
                    const themeName = rule.theme || '未分类';
                    themeFilenameMap.set(themeName, file.replace('.json', ''));
                    console.log(`记录已有主题文件映射: ${themeName} -> ${file}`);
                    continue;
                }

                const theme = rule.theme || '未分类';
                
                if (!themeMap.has(theme)) {
                    themeMap.set(theme, { theme, rules: [] });
                }
                
                // 删除主题属性，因为主题已经在外层
                const { theme: _, ...ruleWithoutTheme } = rule;
                themeMap.get(theme).rules.push(ruleWithoutTheme);
                
                // 删除旧的规则文件
                fs.unlinkSync(filePath);
                console.log(`已删除旧规则文件: ${file}`);
            } catch (error) {
                console.error(`处理文件 ${file} 出错:`, error);
            }
        }

        // 保存按主题分组的规则
        for (const [theme, themeData] of themeMap.entries()) {
            // 使用已有的主题文件名或生成新的
            let filename;
            if (themeFilenameMap.has(theme)) {
                filename = themeFilenameMap.get(theme);
            } else {
                filename = generateThemeFilename(theme);
            }
            
            const themeFilePath = path.join(rulesDir, `${filename}.json`);
            
            // 如果文件已存在，合并规则
            if (fs.existsSync(themeFilePath)) {
                try {
                    const existingData = JSON.parse(fs.readFileSync(themeFilePath, 'utf8'));
                    // 合并规则
                    themeData.rules = [...existingData.rules, ...themeData.rules];
                    console.log(`合并到已有主题文件: ${filename}.json`);
                } catch (error) {
                    console.error(`合并主题文件失败 ${filename}.json:`, error);
                }
            }
            
            fs.writeFileSync(
                themeFilePath,
                JSON.stringify(themeData, null, 2),
                'utf8'
            );
            
            console.log(`已创建/更新主题文件: ${filename}.json，包含 ${themeData.rules.length} 条规则`);
        }

        console.log('迁移完成！');
    } catch (error) {
        console.error('迁移过程出错:', error);
    }
}

// 执行迁移
migrateRules(); 
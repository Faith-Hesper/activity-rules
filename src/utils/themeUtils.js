import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import pinyin from 'pinyin';

// 主题文件名映射缓存
const themeFilenameMap = new Map();

// 为主题生成稳定的文件名
export function generateThemeFilename(theme) {
    const hash = crypto.createHash('md5').update(theme).digest('hex').substring(0, 8);
    
    let prefix = '';
    if (!/[\u4e00-\u9fa5]/.test(theme)) {
        prefix = theme
            .toLowerCase()
            .replace(/[^\w]/g, '_')
            .replace(/\s+/g, '_')
            .substring(0, 10);
        
        if (prefix) {
            prefix += '_';
        }
    }
    
    return `${prefix}${hash}`;
}

// 获取主题文件路径
export function getThemeFilePath(theme, rulesDir) {
    const themeKey = theme || '未分类';
    
    if (!themeFilenameMap.has(themeKey)) {
        themeFilenameMap.set(themeKey, generateThemeFilename(themeKey));
    }
    
    const filename = themeFilenameMap.get(themeKey);
    return path.join(rulesDir, `${filename}.json`);
}

// 初始化主题文件名映射
export function initThemeFilenameMap(rulesDir) {
    try {
        if (!fs.existsSync(rulesDir)) return;
        
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        
        for (const file of files) {
            try {
                const data = fs.readFileSync(path.join(rulesDir, file), 'utf8');
                const themeData = JSON.parse(data);
                
                if (themeData.theme) {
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
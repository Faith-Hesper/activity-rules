import fs from 'fs';
import path from 'path';
import { getThemeFilePath } from '../utils/themeUtils.js';

// 获取或创建主题规则文件
export function getThemeRules(theme, rulesDir) {
    const filePath = getThemeFilePath(theme, rulesDir);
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
export function saveThemeRules(theme, themeData, rulesDir) {
    const filePath = getThemeFilePath(theme, rulesDir);
    fs.writeFileSync(filePath, JSON.stringify(themeData, null, 2), 'utf8');
}

// 获取所有主题
export function getAllThemes(rulesDir) {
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
        
        return themes;
    } catch (error) {
        throw new Error(error.message);
    }
}

// 获取所有规则
export function getAllRules(rulesDir, theme = null) {
    try {
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        let allRules = [];
        
        files.forEach(file => {
            try {
                const data = fs.readFileSync(path.join(rulesDir, file), 'utf8');
                const themeData = JSON.parse(data);
                
                const rulesWithTheme = themeData.rules.map(rule => ({
                    ...rule,
                    theme: themeData.theme
                }));
                
                if (theme) {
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
        
        return allRules.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (error) {
        throw new Error(error.message);
    }
}

// 获取单个规则
export function getRuleById(id, rulesDir) {
    try {
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        
        for (const file of files) {
            try {
                const data = fs.readFileSync(path.join(rulesDir, file), 'utf8');
                const themeData = JSON.parse(data);
                
                const foundRule = themeData.rules.find(r => r.id === id);
                if (foundRule) {
                    return { ...foundRule, theme: themeData.theme };
                }
            } catch (error) {
                console.error(`读取主题文件错误: ${error.message}`);
            }
        }
        
        return null;
    } catch (error) {
        throw new Error(error.message);
    }
}

// 删除规则
export function deleteRule(id, rulesDir) {
    try {
        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        
        for (const file of files) {
            try {
                const filePath = path.join(rulesDir, file);
                const data = fs.readFileSync(filePath, 'utf8');
                const themeData = JSON.parse(data);
                
                const ruleIndex = themeData.rules.findIndex(r => r.id === id);
                if (ruleIndex !== -1) {
                    themeData.rules.splice(ruleIndex, 1);
                    
                    if (themeData.rules.length === 0) {
                        fs.unlinkSync(filePath);
                    } else {
                        fs.writeFileSync(filePath, JSON.stringify(themeData, null, 2), 'utf8');
                    }
                    
                    return true;
                }
            } catch (error) {
                console.error(`处理主题文件错误: ${error.message}`);
            }
        }
        
        return false;
    } catch (error) {
        throw new Error(error.message);
    }
} 
import { getAllThemes, getAllRules, getRuleById, deleteRule, getThemeRules, saveThemeRules } from '../services/ruleService.js';
import { config } from '../config/index.js';

// 获取所有主题
export async function getThemes(req, res) {
    try {
        const themes = await getAllThemes(config.rulesDir);
        res.json(themes);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

// 获取所有规则
export async function getRules(req, res) {
    try {
        const { theme } = req.query;
        const rules = await getAllRules(config.rulesDir, theme);
        res.json(rules);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

// 获取单个规则
export async function getRule(req, res) {
    try {
        const { id } = req.params;
        const rule = await getRuleById(id, config.rulesDir);
        
        if (!rule) {
            return res.status(404).json({ error: '未找到该规则' });
        }
        
        res.json(rule);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

// 删除规则
export async function deleteRuleById(req, res) {
    try {
        const { id } = req.params;
        const success = await deleteRule(id, config.rulesDir);
        
        if (!success) {
            return res.status(404).json({ error: '未找到该规则' });
        }
        
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

// 保存规则
export async function saveRule(req, res) {
    try {
        const { title, theme, content, style } = req.body;
        if (!title || !content) {
            return res.status(400).json({ error: '标题和内容不能为空' });
        }

        const themeValue = theme || config.defaultTheme;
        const themeData = getThemeRules(themeValue, config.rulesDir);
        
        const existingRuleIndex = themeData.rules.findIndex(rule => rule.title === title);
        
        if (existingRuleIndex !== -1) {
            themeData.rules[existingRuleIndex] = {
                ...themeData.rules[existingRuleIndex],
                content,
                style: style || config.defaultStyle,
                updatedAt: new Date().toISOString()
            };
            
            saveThemeRules(themeValue, themeData, config.rulesDir);
            
            res.status(200).json({ 
                ...themeData.rules[existingRuleIndex], 
                theme: themeValue,
                updated: true 
            });
        } else {
            const id = Date.now().toString();
            const rule = {
                id,
                title,
                content,
                style: style || config.defaultStyle,
                createdAt: new Date().toISOString()
            };
            
            themeData.rules.push(rule);
            saveThemeRules(themeValue, themeData, config.rulesDir);

            res.status(201).json({ ...rule, theme: themeValue });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
} 
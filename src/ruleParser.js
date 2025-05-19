import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class RuleParser {
    constructor() {
        this.rules = [];
        this.currentTheme = '';
    }

    parseDocument(content) {
        // 按行分割内容
        const lines = content.split('\n');
        let currentRule = null;
        let isCollectingContent = false;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            // 跳过空行
            if (!line) continue;

            // 检查是否是活动标题行
            if (line.startsWith('活动') && !line.includes('活动时间') && !line.includes('规则介绍')) {
                // 保存之前的规则
                if (currentRule) {
                    this.rules.push(currentRule);
                }

                // 提取纯活动标题（去除"活动一："等前缀和"---"后缀）
                const title = line.replace(/^活动[一二三四五六七八九十]+：/, '').split('---')[0].trim();

                // 创建新规则
                currentRule = {
                    id: Date.now().toString(),
                    title: title,
                    content: '',
                    html: '',
                    createdAt: new Date().toISOString(),
                    style: 'default',
                    updatedAt: new Date().toISOString()
                };
                isCollectingContent = true;
            } 
            // 检查是否是规则介绍
            else if (line.startsWith('规则介绍：') && currentRule) {
                currentRule.content = line.replace('规则介绍：', '').trim();
            }
            // 收集其他内容（如果当前规则存在且内容为空）
            else if (isCollectingContent && currentRule && !currentRule.content) {
                currentRule.content = line;
            }
        }

        // 添加最后一个规则
        if (currentRule) {
            this.rules.push(currentRule);
        }

        return this.rules;
    }

    generateJSON(rules, theme = '未分类') {
        return {
            theme: theme,
            rules: rules
        };
    }

    saveToFile(jsonData, filename) {
        const filePath = path.join(__dirname, '..', 'rules', filename);
        fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2));
    }
}

export default RuleParser; 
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

// 合并同一主题的文件
async function mergeThemeFiles() {
    try {
        if (!fs.existsSync(rulesDir)) {
            console.log('规则目录不存在');
            return;
        }

        const files = fs.readdirSync(rulesDir).filter(file => file.endsWith('.json'));
        console.log(`找到 ${files.length} 个规则文件，开始合并同一主题的文件...`);

        // 按主题收集文件
        const themeFiles = new Map();

        // 读取所有规则文件
        for (const file of files) {
            try {
                const filePath = path.join(rulesDir, file);
                const data = fs.readFileSync(filePath, 'utf8');
                const themeData = JSON.parse(data);

                if (!themeData.theme || !themeData.rules) {
                    console.log(`跳过非主题文件: ${file}`);
                    continue;
                }

                const theme = themeData.theme;
                
                if (!themeFiles.has(theme)) {
                    themeFiles.set(theme, []);
                }
                
                themeFiles.get(theme).push({
                    file,
                    path: filePath,
                    data: themeData
                });
            } catch (error) {
                console.error(`处理文件 ${file} 出错:`, error);
            }
        }

        // 合并每个主题的文件
        for (const [theme, fileList] of themeFiles.entries()) {
            if (fileList.length <= 1) {
                console.log(`主题 "${theme}" 只有一个文件，无需合并`);
                continue;
            }
            
            console.log(`主题 "${theme}" 有 ${fileList.length} 个文件，开始合并...`);
            
            // 生成新的文件名
            const newFilename = generateThemeFilename(theme);
            const targetPath = path.join(rulesDir, `${newFilename}.json`);
            
            // 合并所有规则
            const mergedRules = [];
            const seenIds = new Set(); // 用于去重
            
            for (const fileInfo of fileList) {
                for (const rule of fileInfo.data.rules) {
                    if (!seenIds.has(rule.id)) {
                        mergedRules.push(rule);
                        seenIds.add(rule.id);
                    }
                }
            }
            
            // 按创建时间排序
            mergedRules.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
            // 创建合并的主题数据
            const mergedThemeData = {
                theme,
                rules: mergedRules
            };
            
            // 写入新文件
            fs.writeFileSync(
                targetPath,
                JSON.stringify(mergedThemeData, null, 2),
                'utf8'
            );
            
            console.log(`已创建合并文件: ${newFilename}.json，包含 ${mergedRules.length} 条规则`);
            
            // 删除原来的文件
            for (const fileInfo of fileList) {
                // 如果新文件和旧文件名一样，不删除
                if (path.basename(fileInfo.path) === `${newFilename}.json`) {
                    console.log(`保留文件 ${fileInfo.file} 作为目标文件`);
                    continue;
                }
                fs.unlinkSync(fileInfo.path);
                console.log(`已删除原文件: ${fileInfo.file}`);
            }
        }

        console.log('合并完成！');
    } catch (error) {
        console.error('合并过程出错:', error);
    }
}

// 执行合并
mergeThemeFiles(); 
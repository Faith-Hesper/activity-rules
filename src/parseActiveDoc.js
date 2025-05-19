import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import RuleParser from './ruleParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 读取文档内容
const docPath = path.join(__dirname, '..', 'active.doc');
const content = fs.readFileSync(docPath, 'utf-8');

// 创建解析器实例
const parser = new RuleParser();

// 解析文档
const rules = parser.parseDocument(content);

// 生成JSON
const jsonData = parser.generateJSON(rules, '星彩漫游');

// 保存到文件
const outputFilename = `active_${Date.now()}.json`;
parser.saveToFile(jsonData, outputFilename);

console.log(`解析完成，已保存到 rules/${outputFilename}`); 
import app from './app.js';
import { config } from './config/index.js';
import open from 'open';
import { watch } from 'chokidar';

// 启动服务器
app.listen(config.port, () => {
    console.log(`服务已启动，请访问 http://localhost:${config.port}`);
    open(`http://localhost:${config.port}`);
});

// 监听剪贴板变化
watch('clipboard', {
    persistent: true,
    ignoreInitial: true,
    interval: 1000
}).on('all', () => {
    console.log('剪贴板内容已更新，请刷新浏览器查看最新版本');
}); 
/**
 * 向 hexo-admin 页面注入自定义站点设置 UI
 * 通过 server_middleware 拦截 /admin/ 请求并注入脚本
 *
 * 注意：Hexo 使用 connect 框架，只能用 app.use()
 */
const fs = require('fs');
const path = require('path');

hexo.extend.filter.register('server_middleware', function (app) {
  const adminPath = '/admin/';

  // 读取静态资源内容（预加载到内存）
  const scriptPath = path.join(__dirname, '..', 'admin-assets', 'site-settings-ui.js');
  const cssPath = path.join(__dirname, '..', 'admin-assets', 'site-settings-ui.css');
  const wwwDir = path.join(__dirname, '..', 'node_modules', 'hexo-admin', 'www');
  const indexPath = path.join(wwwDir, 'index.html');

  var scriptContent = '';
  var cssContent = '';
  try { scriptContent = fs.readFileSync(scriptPath, 'utf-8'); } catch (e) {}
  try { cssContent = fs.readFileSync(cssPath, 'utf-8'); } catch (e) {}

  // 服务自定义 JS
  app.use(adminPath + 'site-settings-ui.js', function (req, res) {
    res.setHeader('Content-type', 'application/javascript');
    res.end(scriptContent);
  });

  // 服务自定义 CSS
  app.use(adminPath + 'site-settings-ui.css', function (req, res) {
    res.setHeader('Content-type', 'text/css');
    res.end(cssContent);
  });

  // 拦截 index.html 注入脚本引用
  app.use(adminPath, function (req, res, next) {
    var reqPath = req.url.replace(adminPath, '') || '';
    if (reqPath === '' || reqPath === '/' || reqPath === 'index.html') {
      try {
        var html = fs.readFileSync(indexPath, 'utf-8');

        if (!html.includes('site-settings-ui.js')) {
          html = html.replace(
            'bundle.js',
            'bundle.js"></script>\n<script src="site-settings-ui.js"></script>\n<link rel="stylesheet" href="site-settings-ui.css"'
          );
        }

        res.setHeader('Content-type', 'text/html');
        res.end(html);
      } catch (e) {
        next();
      }
    } else {
      next();
    }
  });

  hexo.log.info('[admin-ui] Custom admin UI injected');
}, 0);

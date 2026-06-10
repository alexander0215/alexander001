/**
 * 站点设置管理 API
 * 提供后台对网站标题、副标题、描述、导航菜单的增删改查
 *
 * 注意：Hexo 使用 connect 而非 express，只能用 app.use() + 手动 method 判断
 */
const fs = require('fs');
const path = require('path');

// 数据文件路径
function getDataFilePath(hexo) {
  return path.join(hexo.base_dir, 'source', '_data', 'site-settings.json');
}

// 读取站点设置
function readSettings(hexo) {
  const filePath = getDataFilePath(hexo);
  const defaults = {
    title: hexo.config.title || '',
    subtitle: hexo.config.subtitle || '',
    description: hexo.config.description || '',
    menu: {}
  };

  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(raw);
      return { ...defaults, ...data };
    }
  } catch (e) {
    // fallback to defaults
  }
  return defaults;
}

// 写入站点设置
function writeSettings(hexo, settings) {
  const filePath = getDataFilePath(hexo);
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const current = readSettings(hexo);
  const merged = { ...current, ...settings };

  fs.writeFileSync(filePath, JSON.stringify(merged, null, 2), 'utf-8');

  // 同步更新 hexo.config
  if (settings.title !== undefined) hexo.config.title = settings.title;
  if (settings.subtitle !== undefined) hexo.config.subtitle = settings.subtitle;
  if (settings.description !== undefined) hexo.config.description = settings.description;

  return merged;
}

// 发送 JSON 响应
function sendJSON(res, data, statusCode) {
  res.statusCode = statusCode || 200;
  res.setHeader('Content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

// 解析 JSON body
function parseBody(req, callback) {
  var body = '';
  req.on('data', function (chunk) { body += chunk; });
  req.on('end', function () {
    try {
      req.body = JSON.parse(body || '{}');
      callback();
    } catch (e) {
      req.body = {};
      callback();
    }
  });
}

// 使用 server_middleware filter（connect 框架）
hexo.extend.filter.register('server_middleware', function (app) {
  const apiPrefix = '/admin/api/site-settings';

  // 使用 app.use 拦截所有 site-settings 相关请求
  app.use(function (req, res, next) {
    // 只处理匹配我们前缀的请求
    if (req.url.indexOf(apiPrefix) !== 0) {
      return next();
    }

    var subPath = req.url.substring(apiPrefix.length) || '';

    try {
      // GET /admin/api/site-settings - 获取所有设置
      if (req.method === 'GET' && (subPath === '' || subPath === '/')) {
        return sendJSON(res, readSettings(hexo));
      }

      // POST /admin/api/site-settings - 保存设置
      if (req.method === 'POST' && (subPath === '' || subPath === '/')) {
        return parseBody(req, function () {
          var settings = writeSettings(hexo, req.body);
          sendJSON(res, { success: true, data: settings });
        });
      }

      // POST /admin/api/site-settings/menu - 添加菜单项
      if (req.method === 'POST' && subPath === '/menu') {
        return parseBody(req, function () {
          var name = req.body.name;
          var url = req.body.url;
          if (!name || !url) {
            return sendJSON(res, { success: false, error: 'name and url are required' }, 400);
          }
          var current = readSettings(hexo);
          if (!current.menu) current.menu = {};
          current.menu[name] = url;
          var updated = writeSettings(hexo, { menu: current.menu });
          sendJSON(res, { success: true, data: updated });
        });
      }

      // DELETE /admin/api/site-settings/menu/:name - 删除菜单项
      if (req.method === 'DELETE' && subPath.indexOf('/menu/') === 0) {
        var menuName = decodeURIComponent(subPath.replace('/menu/', ''));
        var current = readSettings(hexo);
        if (current.menu && current.menu[menuName] !== undefined) {
          delete current.menu[menuName];
          writeSettings(hexo, { menu: current.menu });
        }
        return sendJSON(res, { success: true, data: current });
      }

      // 未匹配的路由
      next();
    } catch (e) {
      sendJSON(res, { success: false, error: e.message }, 500);
    }
  });

  hexo.log.info('[site-settings] API registered at ' + apiPrefix);
}, 0);

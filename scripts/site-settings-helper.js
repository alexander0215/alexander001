/**
 * 站点设置 Helper
 * 将数据文件中的设置注入到 hexo.config 和 theme 配置中
 * 确保模板渲染时使用最新设置
 */
const fs = require('fs');
const path = require('path');

hexo.extend.filter.register('before_generate', function () {
  const dataFile = path.join(hexo.base_dir, 'source', '_data', 'site-settings.json');

  try {
    if (fs.existsSync(dataFile)) {
      const settings = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));

      // 同步标题、副标题、描述到 config
      if (settings.title) hexo.config.title = settings.title;
      if (settings.subtitle) hexo.config.subtitle = settings.subtitle;
      if (settings.description) hexo.config.description = settings.description;

      // 同步菜单到 theme.menu
      if (settings.menu && hexo.theme && hexo.theme.config) {
        hexo.theme.config.menu = settings.menu;
      }
    }
  } catch (e) {
    // 数据文件读取失败时保持默认配置
    console.warn('[site-settings] Failed to load site settings:', e.message);
  }
});

// 注册 menu helper，让模板中可以使用 site_menu 获取菜单
hexo.extend.helper.register('site_menu', function () {
  try {
    const dataFile = path.join(hexo.base_dir, 'source', '_data', 'site-settings.json');
    if (fs.existsSync(dataFile)) {
      const settings = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
      return settings.menu || {};
    }
  } catch (e) {
    // fallback
  }
  // 回退到主题配置
  return (hexo.theme && hexo.theme.config && hexo.theme.config.menu) || {};
});

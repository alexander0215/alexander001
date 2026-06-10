/**
 * 站点设置管理 UI
 * 注入到 hexo-admin Settings 页面，提供网站标题/副标题/描述/菜单的编辑功能
 */
(function () {
  'use strict';

  var API_BASE = '/admin/api';

  // 显示提示消息
  function showToast(message, type) {
    type = type || 'success';
    var toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText =
      'position:fixed;top:20px;right:20px;padding:12px 24px;border-radius:6px;' +
      'color:#fff;font-size:14px;z-index:99999;animation:siteSettingsFadeIn 0.3s ease;' +
      (type === 'success'
        ? 'background:#10b981;'
        : type === 'error'
          ? 'background:#ef4444;'
          : 'background:#3b82f6;');
    document.body.appendChild(toast);
    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, 2500);
  }

  // 加载设置数据
  function loadSettings(cb) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', API_BASE + '/site-settings');
    xhr.onload = function () {
      try { cb(JSON.parse(xhr.responseText)); } catch (e) { cb(null); }
    };
    xhr.onerror = function () { cb(null); };
    xhr.send();
  }

  // 保存设置
  function saveSettings(data, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open('POST', API_BASE + '/site-settings');
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onload = function () {
      try { cb(JSON.parse(xhr.responseText)); } catch (e) { cb(null); }
    };
    xhr.onerror = function () { cb(null); };
    xhr.send(JSON.stringify(data));
  }

  // 添加菜单项
  function addMenuItem(name, url, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open('POST', API_BASE + '/site-settings/menu');
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onload = function () {
      try { cb(JSON.parse(xhr.responseText)); } catch (e) { cb(null); }
    };
    xhr.onerror = function () { cb(null); };
    xhr.send(JSON.stringify({ name: name, url: url }));
  }

  // 删除菜单项
  function deleteMenuItem(name, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open('DELETE', API_BASE + '/site-settings/menu/' + encodeURIComponent(name));
    xhr.onload = function () {
      try { cb(JSON.parse(xhr.responseText)); } catch (e) { cb(null); }
    };
    xhr.onerror = function () { cb(null); };
    xhr.send();
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderMenuItems(menu) {
    if (!menu || Object.keys(menu).length === 0) {
      return '<div class="site-settings-empty">暂无菜单项，请添加</div>';
    }
    var html = '';
    for (var name in menu) {
      if (!menu.hasOwnProperty(name)) continue;
      html +=
        '<div class="site-settings-menu-item" data-name="' + escapeHtml(name) + '">' +
        '  <span class="site-settings-menu-name">' + escapeHtml(name) + '</span>' +
        '  <span class="site-settings-menu-url">' + escapeHtml(menu[name]) + '</span>' +
        '  <button class="site-settings-btn site-settings-btn-danger site-settings-btn-sm" data-action="delete-menu" data-name="' + escapeHtml(name) + '">删除</button>' +
        '</div>';
    }
    return html;
  }

  function rebindDeleteButtons() {
    var buttons = document.querySelectorAll('[data-action="delete-menu"]');
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        btn.onclick = function () {
          var name = btn.getAttribute('data-name');
          if (!confirm('确定要删除菜单项 "' + name + '" 吗？')) return;
          deleteMenuItem(name, function (result) {
            if (result && result.success) {
              showToast('菜单项已删除！');
              var list = document.getElementById('ss-menu-list');
              if (list) list.innerHTML = renderMenuItems(result.data.menu || {});
              rebindDeleteButtons();
            } else {
              showToast('删除失败', 'error');
            }
          });
        };
      })(buttons[i]);
    }
  }

  // 渲染站点设置面板
  function renderSiteSettings(container, settings) {
    // 移除旧面板
    var oldPanel = document.getElementById('site-settings-panel');
    if (oldPanel) oldPanel.remove();

    var panel = document.createElement('div');
    panel.id = 'site-settings-panel';
    panel.className = 'site-settings-panel';

    panel.innerHTML =
      '<div class="site-settings-header">' +
      '  <h2>站点信息设置</h2>' +
      '  <p class="site-settings-desc">管理网站标题、副标题、描述和导航菜单</p>' +
      '</div>' +
      '<div class="site-settings-section">' +
      '  <h3 class="site-settings-section-title">基本信息</h3>' +
      '  <div class="site-settings-field">' +
      '    <label>网站标题</label>' +
      '    <input type="text" id="ss-title" value="' + escapeHtml(settings.title || '') + '" placeholder="输入网站标题">' +
      '  </div>' +
      '  <div class="site-settings-field">' +
      '    <label>副标题</label>' +
      '    <input type="text" id="ss-subtitle" value="' + escapeHtml(settings.subtitle || '') + '" placeholder="输入副标题">' +
      '  </div>' +
      '  <div class="site-settings-field">' +
      '    <label>网站描述</label>' +
      '    <textarea id="ss-description" rows="3" placeholder="输入网站描述">' + escapeHtml(settings.description || '') + '</textarea>' +
      '  </div>' +
      '  <button class="site-settings-btn site-settings-btn-primary" id="ss-save-basic">保存基本信息</button>' +
      '</div>' +
      '<div class="site-settings-section">' +
      '  <h3 class="site-settings-section-title">导航菜单管理</h3>' +
      '  <div class="site-settings-field">' +
      '    <div class="site-settings-menu-add">' +
      '      <input type="text" id="ss-menu-name" placeholder="菜单名称（如：首页）">' +
      '      <input type="text" id="ss-menu-url" placeholder="链接地址（如：/ 或 /archives）">' +
      '      <button class="site-settings-btn site-settings-btn-success" id="ss-add-menu">添加菜单</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="site-settings-menu-list" id="ss-menu-list">' +
      renderMenuItems(settings.menu || {}) +
      '  </div>' +
      '</div>';

    container.appendChild(panel);

    // 保存基本信息
    var saveBtn = document.getElementById('ss-save-basic');
    if (saveBtn) {
      saveBtn.onclick = function () {
        var title = document.getElementById('ss-title').value.trim();
        var subtitle = document.getElementById('ss-subtitle').value.trim();
        var description = document.getElementById('ss-description').value.trim();
        if (!title) { showToast('网站标题不能为空', 'error'); return; }
        saveSettings({ title: title, subtitle: subtitle, description: description }, function (result) {
          if (result && result.success) {
            showToast('基本信息保存成功！刷新网站可见效果');
          } else {
            showToast('保存失败: ' + ((result && result.error) || '未知错误'), 'error');
          }
        });
      };
    }

    // 添加菜单
    var addBtn = document.getElementById('ss-add-menu');
    if (addBtn) {
      addBtn.onclick = function () {
        var name = document.getElementById('ss-menu-name').value.trim();
        var url = document.getElementById('ss-menu-url').value.trim();
        if (!name || !url) { showToast('菜单名称和链接地址不能为空', 'error'); return; }
        addMenuItem(name, url, function (result) {
          if (result && result.success) {
            showToast('菜单项添加成功！');
            var list = document.getElementById('ss-menu-list');
            if (list) list.innerHTML = renderMenuItems(result.data.menu || {});
            document.getElementById('ss-menu-name').value = '';
            document.getElementById('ss-menu-url').value = '';
            rebindDeleteButtons();
          } else {
            showToast('添加失败: ' + ((result && result.error) || '未知错误'), 'error');
          }
        });
      };
    }

    rebindDeleteButtons();
  }

  // 将面板挂载到 Settings 页面下方
  function mountPanel() {
    // hexo-admin 用 React，Settings 内容在 .settings 容器内
    // 尝试多个可能的选择器
    var container = document.querySelector('.settings') ||
                    document.querySelector('#settings') ||
                    document.querySelector('[data-reactroot]');

    if (!container) {
      // 如果找不到，尝试挂到 body
      container = document.body;
    }

    loadSettings(function (settings) {
      if (settings) {
        renderSiteSettings(container, settings);
      } else {
        console.warn('[site-settings] Failed to load settings from API');
      }
    });
  }

  // 监听 hash 变化 + 轮询
  var lastHash = '';
  var mountAttempts = 0;
  var maxAttempts = 20;

  function tryMount() {
    var hash = window.location.hash;
    if (hash.indexOf('#/settings') === 0 && mountAttempts < maxAttempts) {
      mountAttempts++;
      var container = document.querySelector('.settings');
      if (container && !document.getElementById('site-settings-panel')) {
        mountPanel();
      } else if (!container) {
        setTimeout(tryMount, 500);
      }
    }
  }

  // 初次加载
  setTimeout(tryMount, 800);

  // 监听 hash 变化
  window.addEventListener('hashchange', function () {
    mountAttempts = 0;
    lastHash = window.location.hash;
    setTimeout(tryMount, 400);
  });

  // 备用轮询（React 渲染可能较慢）
  setInterval(function () {
    if (window.location.hash.indexOf('#/settings') === 0) {
      if (!document.getElementById('site-settings-panel')) {
        tryMount();
      }
    }
  }, 2000);
})();

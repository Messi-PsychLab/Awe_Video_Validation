'use strict';
let VIDEO_CATALOG;
const experimentEntry=document.currentScript.dataset.entry==='exp_PC.js'?'exp_PC.js':'exp.js';
(async () => {
  try {
    const response = await fetch(CONFIG.manifest);
    if (!response.ok) throw Error('素材清单无法读取。');
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 20) throw Error('素材清单应有 20 段视频。');
    VIDEO_CATALOG = rows.map(row => {
      if (!/^https:\/\/github\.com\/psychleo\/Awe_Video_Validation\/releases\/download\/[^/]+\/[^/]+$/.test(row.url))
        throw Error('素材地址与实验仓库不符。');
      const id = row.filename.replace(/\.mp4$/i, '');
      return { id, condition: row.condition, url: row.url };
    });
    const script = document.createElement('script');
    script.src = experimentEntry;
    script.onerror = () => showStartupError('实验程序加载失败。');
    document.body.append(script);
  } catch (error) {
    showStartupError(error.message);
  }
})();
function showStartupError(message) {
  const root = document.getElementById('experiment');
  root.innerHTML = '<section class="screen"><h1>实验暂时无法打开</h1><p></p><button class="primary">重试</button></section>';
  root.querySelector('p').textContent = message;
  root.querySelector('button').onclick = () => location.reload();
}

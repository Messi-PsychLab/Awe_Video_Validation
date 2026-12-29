# 短片观看与情绪评价

入口是 RunExp.html。发布时保留 experiment/ 与上级目录 stimuli.json 的相对位置。

- 在 config.js 修改评分题目和锚点。新增或更换评分变量时，同步修改 functions.js 中的 CSV 表头，并更新 CONFIG.version 以隔离旧版本进度。
- 在仓库根目录 stimuli.json 修改视频文件名、条件与 Release URL，同时更新 stimuli.csv。当前设计要求 High Awe 和 Low Awe 各 10 段，视频素材单独保存在 Release。
- 试次结束后保存进度。恢复时，已完成的视频与评分不重复。已播完但未提交评分的试次会回到评分页，尚未完整看完的试次从视频开头恢复。
- 浏览器仅保存本机进度。完毕后下载 CSV，并将文件单独发送给研究人员。公开视频本身从 GitHub 获取。

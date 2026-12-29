// 正式实验前请核对实际视频文件名；路径区分大小写。
const CONFIG = {
  version: 'awe-validation-v1',
  fixationMs: 1000,
  restMs: 30000,
  manifest: '../stimuli.json',
  // 评分题目的中文表述暂定；正式收集前可在这里统一修改。
  items: [
    {key:'awe', label:'敬畏', min:'完全没有', max:'非常强烈'},
    {key:'sadness', label:'悲伤', min:'完全没有', max:'非常强烈'},
    {key:'happiness', label:'快乐', min:'完全没有', max:'非常强烈'},
    {key:'anxiety', label:'焦虑', min:'完全没有', max:'非常强烈'},
    {key:'arousal', label:'唤醒度', min:'非常平静', max:'非常激动'}
  ]
};

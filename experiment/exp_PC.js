'use strict';

// 电脑版播放区域的最大尺寸，单位为 CSS 像素。
const Video_Wid = 782;
const Video_Hig = 440;
const START_BUFFER_SECONDS = 8;
const root=document.getElementById('experiment');
const fullscreenHost=document.documentElement;
const fullscreenElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
// Request element fullscreen only. Native video fullscreen can expose iOS controls.
function applyFullscreenFallback(){
  root.classList.toggle('experiment-viewport',!fullscreenElement());
}
function requestExperimentFullscreen(){
  if(fullscreenElement()||document.hidden)return;
  const request=fullscreenHost.requestFullscreen||fullscreenHost.webkitRequestFullscreen;
  if(!request||document.fullscreenEnabled===false||document.webkitFullscreenEnabled===false){
    applyFullscreenFallback();
    return;
  }
  try{
    // This must run directly inside an intentional button press.
    Promise.resolve(request.call(fullscreenHost)).catch(applyFullscreenFallback);
  }catch{
    applyFullscreenFallback();
  }
}
const fullscreenStyle=document.createElement('style');
fullscreenStyle.textContent=
  '#experiment.experiment-viewport{position:fixed;inset:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);width:auto;min-height:0;overflow:auto;overscroll-behavior:contain}'+
  '#experiment.experiment-viewport .jspsych-content-wrapper{min-height:100%}'+
  '.video-stage.pc-video>video{width:min(' + Video_Wid + 'px,100vw);height:min(' + Video_Hig + 'px,100vh);height:min(' + Video_Hig + 'px,100dvh);object-fit:contain;pointer-events:none;user-select:none;-webkit-touch-callout:none}';
document.head.append(fullscreenStyle);
document.addEventListener('fullscreenchange',applyFullscreenFallback);
document.addEventListener('webkitfullscreenchange',applyFullscreenFallback);
let state;
try{
  const key=STORE_KEY+':test';localStorage.setItem(key,'1');localStorage.removeItem(key);
  state=getState();
  if(state){state.reloads=(state.reloads||0)+1;}else{state=initialState();}
  saveState(state);
}catch(e){
  root.innerHTML='<section class="screen"><h1>无法安全保存实验记录</h1><p>'+escapeHTML(e.message)+'</p><p>请使用普通浏览器窗口，并联系研究人员。</p></section>';
  throw e;
}
const engine=initJsPsych({display_element:'experiment'});
function persist(){try{saveState(state);return true;}catch(e){alert('无法保存实验记录，请勿关闭网页。请下载已有数据并联系研究人员。');return false;}}
class ScreenPlugin{
  static info={name:'awe-screen',parameters:{render:{type:jsPsychModule.ParameterType.FUNCTION}}};
  constructor(j){this.j=j;}
  trial(display,trial){trial.render(display,data=>this.j.finishTrial(data||{}));}
}
const screen=render=>({type:ScreenPlugin,render});
const conditional=(trial,fn)=>({timeline:[trial],conditional_function:fn});
const finishButton=(d,done,id='next')=>{d.querySelector('#'+id).onclick=()=>done();};
const fixation=()=>screen((d,done)=>{d.innerHTML='<div class="fixation" aria-label="注视点">+</div>';setTimeout(done,CONFIG.fixationMs);});
const notDone=i=>state.rows.length<=i;
function intro(d,done){
  const existing=state.profile!==null;
  d.innerHTML='<section class="screen"><h1>短片观看与情绪评价</h1><p>实验编号：<strong>'+escapeHTML(state.id)+'</strong></p>'+
    (existing?'<p>检测到已有记录（'+state.rows.length+'/20段），将从上次进度继续。</p>':'<p>本实验包含20段约1分钟的短片，每段结束后请评价当下感受。预计约25–35分钟，中途有30秒休息。</p>')+
    '<p class="muted">请使用电脑浏览器完成实验，保持同一台电脑和同一浏览器，不使用无痕模式。</p>'+
    '<button id="next" class="primary">'+(existing?'继续实验 / 下载数据':'开始准备')+'</button>'+
    (existing?'<button id="backup" class="secondary">下载目前的实验数据（'+state.rows.length+'段）</button>':'')+'</section>';
  d.querySelector('#next').onclick=()=>{
    applyFullscreenFallback();
    requestExperimentFullscreen();
    done();
  };
  const backup=d.querySelector('#backup');if(backup)backup.onclick=()=>exportData(state);
}
function instructions(d,done){
  d.innerHTML='<section class="screen"><h1>实验操作指南</h1><ul>'+
    '<li><b>选择地点：</b>请找安静安全、可以坐稳的地方，不要在走路、驾车或忙碌时做实验。</li>'+
    '<li><b>准备耳机：</b>戴好耳机，音量调至清晰舒适；开启勿扰模式，保持屏幕亮起。</li>'+
    '<li><b>观看短片：</b>每段短片需点击开始播放，保持页面在前台，勿切换应用或查看消息。</li>'+
    '<li><b>完成评价：</b>播放结束后，根据此刻真实感受对每一项评分；没有标准答案。</li>'+
    '<li><b>中途休息：</b>每10段为一组，两组之间休息30秒。</li>'+
    '<li><b>提交数据：</b>完成后下载CSV文件，单独发给研究人员的微信，不要发送到群聊。</li></ul>'+
    '<p class="muted">若视频卡顿，可按提示重试。同一浏览器中重新打开可恢复已保存的进度；勿清理网页数据。</p>'+
    '<button class="primary" id="next">我已了解，继续</button></section>';finishButton(d,done);
}
function demographics(d,done){
  d.innerHTML='<section class="screen"><h1>基本信息</h1><p class="muted">实验编号由系统生成，无需手动填写。</p>'+
    '<form id="profile"><label class="field" for="age">年龄（周岁）</label><input id="age" type="number" inputmode="numeric" min="1" max="120" step="1" required placeholder="请输入年龄">'+
    '<label class="field" for="sex">性别</label><select id="sex" required><option value="">请选择</option><option>男</option><option>女</option><option>其他/不愿透露</option></select>'+
    '<label class="field" for="college">是否为在校大学生</label><select id="college" required><option value="">请选择</option><option>是</option><option>否</option></select>'+
    '<label class="field" for="alipay">支付宝收款账号</label><input id="alipay" type="text" inputmode="email" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="100" required placeholder="手机号或邮箱">'+
    '<p class="muted">该账号仅供研究人员发放被试费。请勿填写密码、验证码或身份证号码。账号和实验信息将一起保存在本机缓存及下载的CSV中，不会由本网页自动上传。请仅私发研究人员。</p>'+
    '<label class="consent"><input type="checkbox" required><span>我已了解实验流程及上述数据保存方式，自愿参加实验。</span></label>'+
    '<button type="submit" class="primary">确认并进入实验</button></form><p id="status" class="status" role="status"></p></section>';
  d.querySelector('#profile').onsubmit=e=>{e.preventDefault();let a=d.querySelector('#alipay').value.trim();
    if(!a){d.querySelector('#status').textContent='请输入收款账号。';return;}
    state.profile={age:Number(d.querySelector('#age').value),sex:d.querySelector('#sex').value,college:d.querySelector('#college').value,alipay:a,ua:navigator.userAgent};
    if(persist())done();};
}
// Keep at most one prepared element. Reusing it preserves any buffered bytes.
let preparedVideo=null;
function prepareVideo(item){
  if(!item||document.hidden)return;
  const video=document.createElement('video');
  video.playsInline=true;
  video.setAttribute('webkit-playsinline','');
  video.preload='metadata';
  video.src=item.src;
  preparedVideo={src:item.src,video};
}
function videoStage(i){return screen((d,done)=>{
  const item=state.order[i];
  d.innerHTML='<div class="video-stage pc-video"><div class="video-overlay"><p id="video-hint" role="status">第 '+(i+1)+' / 20 段 · 请确认已戴好耳机</p><button id="start-video">开始播放</button></div></div>';
  const stage=d.querySelector('.video-stage'),overlay=d.querySelector('.video-overlay'),btn=d.querySelector('#start-video'),hint=d.querySelector('#video-hint');
  const warm=preparedVideo;
  preparedVideo=null;
  if(warm&&warm.src!==item.src){warm.video.removeAttribute('src');warm.video.load();}
  const v=warm?.src===item.src?warm.video:document.createElement('video');
  v.preload='auto';
  v.setAttribute('webkit-playsinline','');
  v.setAttribute('disablepictureinpicture','');
  v.setAttribute('disableremoteplayback','');
  v.setAttribute('controlslist','nodownload noplaybackrate noremoteplayback');
  v.tabIndex=-1;
  stage.prepend(v);
  v.controls=false;
  v.removeAttribute('controls');
  v.playsInline=true;
  v.defaultPlaybackRate=1;
  v.playbackRate=1;
  let started=null,startWall=0,finished=false,bufferAt=null,bufferMs=0,bufferCount=0,seekCount=0,lastTime=0,correcting=false,needsReload=false;
  let loadTimer,noticeTimer,waitingForPlayback=false,playGeneration=0;
  const LOAD_TIMEOUT=20000;
  let startupTimer;
  function stopStartupBuffer(){
    clearInterval(startupTimer);
    startupTimer=undefined;
  }
  function prepareStart(){
    stopStartupBuffer();
    btn.textContent='准备中';
    btn.disabled=true;
    overlay.hidden=false;
    hint.textContent='正在准备视频，请稍候…';
    const deadline=performance.now()+LOAD_TIMEOUT;
    function check(){
      if(v.error){loadError();return;}
      const target=Number.isFinite(v.duration)&&v.duration>0
        ?Math.min(START_BUFFER_SECONDS,v.duration):START_BUFFER_SECONDS;
      const ranges=v.buffered;
      const bufferedFromStart=ranges.length&&ranges.start(0)<=0.05?ranges.end(0):0;
      if(v.readyState>=2&&bufferedFromStart+0.001>=target){
        stopStartupBuffer();
        prompt('开始播放','第 '+(i+1)+' / 20 段 · 视频已准备好');
      }else if(performance.now()>=deadline){
        stopStartupBuffer();
        needsReload=true;
        prompt('重新加载','起播缓冲尚未完成。请检查网络，点击重试。');
      }
    }
    startupTimer=setInterval(check,200);
    check();
  }
  function clearLoading(){
    clearTimeout(loadTimer);
    clearTimeout(noticeTimer);
    waitingForPlayback=false;
  }
  function waitForPlayback(initial){
    if(waitingForPlayback)return;
    waitingForPlayback=true;
    const showLoading=()=>{
      if(!waitingForPlayback||document.hidden)return;
      hint.textContent=initial?'正在加载视频，请稍候…':'视频正在缓冲，请稍候…';
      btn.textContent='加载中';
      btn.disabled=true;
      overlay.hidden=false;
    };
    if(initial)showLoading();
    else noticeTimer=setTimeout(showLoading,1500);
    loadTimer=setTimeout(()=>{
      if(!waitingForPlayback||finished)return;
      if(document.hidden){clearLoading();v.pause();return;}
      clearLoading();
      ++playGeneration;
      needsReload=true;
      v.pause();
      endBuffer();
      prompt('重新加载','网络响应较慢。点击重试，本段将从头播放。');
    },LOAD_TIMEOUT);
  }
  const onFullscreenChange=()=>{
    if(!fullscreenElement()&&!needsReload&&!v.paused&&!v.ended){
      v.pause();
      prompt('继续播放','已退出系统全屏。点击继续观看。');
    }
  };
  document.addEventListener('fullscreenchange',onFullscreenChange);
  document.addEventListener('webkitfullscreenchange',onFullscreenChange);
  function releaseVideo(){
    stopStartupBuffer();
    clearLoading();
    document.removeEventListener('fullscreenchange',onFullscreenChange);
    document.removeEventListener('webkitfullscreenchange',onFullscreenChange);
    v.removeAttribute('src');
    v.load();
    done();
  }
  const prompt=(label,msg)=>{btn.textContent=label;hint.textContent=msg;btn.disabled=false;overlay.hidden=false;};
  const stopVis=visibilityTracker(()=>{if(!v.paused&&!v.ended)v.pause();});
  const endBuffer=()=>{if(bufferAt!==null){bufferMs+=performance.now()-bufferAt;bufferAt=null;}};
  v.addEventListener('waiting',()=>{
    if(v.paused||v.ended||needsReload||finished)return;
    if(started&&bufferAt===null){bufferAt=performance.now();bufferCount++;}
    waitForPlayback(!started);
  });
  v.addEventListener('playing',()=>{clearLoading();endBuffer();if(document.hidden){v.pause();return;}if(!started){started=now();startWall=performance.now();}overlay.hidden=true;});
  v.addEventListener('pause',()=>{clearLoading();endBuffer();if(!finished&&!v.ended&&!needsReload)prompt('继续播放','请保持页面在前台，点击继续观看。');});
  v.addEventListener('timeupdate',()=>{if(!v.seeking&&!correcting)lastTime=v.currentTime;});
  function restorePosition(){
    if(correcting||needsReload||finished||Math.abs(v.currentTime-lastTime)<0.04)return;
    seekCount++;
    correcting=true;
    try{v.currentTime=lastTime;}
    catch{correcting=false;}
  }
  v.addEventListener('seeking',restorePosition);
  v.addEventListener('seeked',()=>{correcting=false;});
  v.addEventListener('ratechange',()=>{
    if(v.defaultPlaybackRate!==1)v.defaultPlaybackRate=1;
    if(v.playbackRate!==1)v.playbackRate=1;
  });
  function loadError(){
    stopStartupBuffer();
    clearLoading();
    ++playGeneration;
    endBuffer();
    needsReload=true;
    prompt('重新加载','视频加载失败。请检查网络后重试；此段将从头播放。');
  }
  v.addEventListener('error',loadError);
  btn.onclick=()=>{
    if(document.hidden)return;
    if(needsReload||v.error){
      needsReload=false;
      started=null;
      lastTime=0;
      correcting=false;
      endBuffer();
      v.load();
      prepareStart();
      return;
    }
    state.attempts[item.id]=(state.attempts[item.id]||0)+1;
    if(!persist())return;
    waitForPlayback(true);
    const generation=++playGeneration;
    // Directly call play inside the click gesture for iOS and Android audio autoplay policies.
    v.defaultPlaybackRate=1;
    v.playbackRate=1;
    const p=v.play();
    requestExperimentFullscreen();
    if(p&&p.catch)p.catch(()=>{
      if(generation!==playGeneration||finished||needsReload)return;
      clearLoading();
      if(v.error)loadError();
      else prompt('继续播放','未能开始播放，请再次点击。');
    });
  };
  v.addEventListener('ended',()=>{
    if(finished)return;
    clearLoading();
    const played=Array.from({length:v.played.length},(_,j)=>v.played.end(j)-v.played.start(j)).reduce((a,b)=>a+b,0);
    if(!started||!Number.isFinite(v.duration)||played<v.duration*.97){needsReload=true;prompt('重新播放','未检测到完整播放，请重新观看本段。');return;}
    finished=true;endBuffer();const vis=stopVis();
    state.pending={video_id:item.id,video_started_at:started,video_ended_at:now(),video_duration_s:seconds(v.duration),played_s:seconds(played),playback_wall_s:seconds((performance.now()-startWall)/1000),hidden_count:vis.count,hidden_s:vis.seconds,buffer_count:bufferCount,buffer_s:seconds(bufferMs/1000),playback_attempts:state.attempts[item.id],seek_count:seekCount};
    if(!persist()){finished=false;prompt('保存并继续','请确认本机存储可用，再点击继续。');btn.onclick=()=>{if(persist())releaseVideo();};return;}
    releaseVideo();
  });
  stage.oncontextmenu=e=>e.preventDefault();
  if(!v.getAttribute('src'))v.src=item.src;
  prepareStart();
});}
function ratingStage(i){return screen((d,done)=>{
  const item=state.order[i];const pending=state.pending;
  if(!pending||pending.video_id!==item.id){d.innerHTML='<section class="screen"><h1>记录异常</h1><p>请联系研究人员。</p></section>';return;}
  const t0=performance.now(),stopVis=visibilityTracker(),answers={};
  d.innerHTML='<section class="screen"><p class="progress">第 '+(i+1)+' / 20 段</p><h1>此刻的真实感受</h1><p class="muted">请评价观看刚才短片后，此刻感受到的程度。</p>'+
    CONFIG.items.map(x=>'<div class="rating unanswered" data-key="'+x.key+'"><div class="rating-head"><strong>'+escapeHTML(x.label)+'</strong><span class="value" aria-live="polite">未评分</span></div><input type="range" min="0" max="100" step="1" value="50" aria-label="'+escapeHTML(x.label)+'"><div class="anchors"><span>0 · '+escapeHTML(x.min)+'</span><span>100 · '+escapeHTML(x.max)+'</span></div></div>').join('')+
    '<p id="remaining" class="muted">请完成所有评分（0/5）。</p><button class="primary" id="next" hidden>下一页</button></section>';
  prepareVideo(state.order[i+1]);
  d.querySelectorAll('.rating').forEach(el=>{
    const key=el.dataset.key,r=el.querySelector('input');
    function answer(){answers[key]=Number(r.value);el.classList.remove('unanswered');el.querySelector('.value').textContent=r.value;
      const n=Object.keys(answers).length;d.querySelector('#remaining').textContent='已完成 '+n+' / '+CONFIG.items.length+' 项评分';d.querySelector('#next').hidden=n!==CONFIG.items.length;}
    // A tap on the existing midpoint is a valid response; keyboard and touch both supported.
    r.addEventListener('input',answer);r.addEventListener('change',answer);r.addEventListener('click',answer); r.addEventListener('pointerup',answer);
    r.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();answer();}});
  });
  d.querySelector('#next').onclick=()=>{
    if(Object.keys(answers).length!==CONFIG.items.length)return;
    const vis=stopVis();
    const row={block:item.block,trial_order:item.order,video_id:item.id,condition:item.condition,...answers,...pending,rating_hidden_count:vis.count,rating_rt_ms:Math.round(performance.now()-t0),rating_submitted_at:now(),viewport_width:innerWidth,viewport_height:innerHeight,reload_count:state.reloads};
    state.rows.push(row);state.pending=null;
    if(!persist()){state.rows.pop();state.pending=pending;return;}done();
  };
});}
function restStage(d,done){
  d.innerHTML='<section class="screen"><h1>第一组完成</h1><p>请休息30秒，可以闭目放松。准备好后继续第二组。</p><div class="rest-number" id="count">30</div><button class="primary" id="next" disabled>休息中</button></section>';
  let remaining=CONFIG.restMs,last=performance.now();
  const timer=setInterval(()=>{const current=performance.now();if(!document.hidden)remaining=Math.max(0,remaining-(current-last));last=current;d.querySelector('#count').textContent=Math.ceil(remaining/1000);if(remaining<=0){clearInterval(timer);d.querySelector('#next').disabled=false;d.querySelector('#next').textContent='继续第二组';}},100);
  d.querySelector('#next').onclick=()=>{state.restDone=true;if(persist())done();else state.restDone=false;};
}
function finalStage(d){
  d.innerHTML='<section class="screen"><h1>实验完成，感谢参与！</h1><p>实验编号：<strong>'+escapeHTML(state.id)+'</strong></p><p>已保存 '+state.rows.length+' / 20 段评价。请点击下方按钮下载CSV文件，然后将文件单独发送给研究人员的微信。</p>'+
    '<button class="primary" id="download">下载实验数据（CSV）</button><p class="muted">请确认 CSV 已保存到电脑，再将文件单独发送给研究人员。请勿发送截图或发到群聊。</p>'+
    '<p id="status" role="status" class="status"></p><button class="secondary" id="clear" hidden>确认已发给研究人员，清除本机记录</button></section>';
  d.querySelector('#download').onclick=()=>{exportData(state);d.querySelector('#status').textContent='已请求下载。请确认文件已成功保存；如未成功可再次点击。';d.querySelector('#clear').hidden=false;};
  d.querySelector('#clear').onclick=()=>{if(!confirm('请先确认CSV已成功发送并且无需补发。清除后无法再恢复本机实验记录。'))return;localStorage.removeItem(STORE_KEY);d.innerHTML='<section class="screen"><h1>实验记录已清除</h1><p>感谢你的参与！请关闭网页。</p></section>';};
}
const timeline=[screen(intro),
  conditional({timeline:[screen(instructions),screen(demographics)]},()=>!state.profile)];
for(let i=0;i<20;i++){
  if(i===10)timeline.push(conditional(screen(restStage),()=>!state.restDone&&state.rows.length===10));
  timeline.push(conditional({timeline:[
    conditional({timeline:[fixation(),videoStage(i)]},()=>!(state.pending&&state.pending.video_id===state.order[i].id)),
    ratingStage(i)
  ]},()=>notDone(i)));
}
timeline.push(screen(finalStage));
engine.run(timeline);


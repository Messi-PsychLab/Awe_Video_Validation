'use strict';
const STORE_KEY = 'awe_validation:'+CONFIG.version+':'+location.pathname;
const now = ()=>new Date().toISOString();
const shuffle = xs => { const a=xs.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
function randomID(){
  // prefix avoids Excel interpreting an 8-digit code as a number.
  const x=new Uint32Array(1); crypto.getRandomValues(x);
  return 'P'+String(10000000+(x[0]%90000000));
}
function balancedOrder(high,low){
  if(high.length!==10||low.length!==10||new Set([...high,...low].map(x=>x.id)).size!==20)
    throw Error('请检查配置：应有20个不重复的视频编号。');
  const h=shuffle(high), l=shuffle(low);
  let result=[];
  for(let b=0;b<2;b++){
    const pool=h.slice(b*5,b*5+5).concat(l.slice(b*5,b*5+5));
    let candidate;
    for(let tries=0;tries<5000;tries++){
      candidate=shuffle(pool);
      const s=result.concat(candidate).map(x=>x.condition[0]).join('');
      if(!/HHHH|LLLL/.test(s))break;
      candidate=null;
    }
    if(!candidate)throw Error('无法生成随机顺序，请重新开始。');
    result=result.concat(candidate);
  }
  return result.map((x,i)=>({...x,block:Math.floor(i/10)+1,order:i+1,
    src:x.url}));
}
function initialState(){return {version:CONFIG.version,id:randomID(),created:now(),profile:null,order:balancedOrder(VIDEO_CATALOG.filter(x=>x.condition==='High Awe'),VIDEO_CATALOG.filter(x=>x.condition==='Low Awe')),rows:[],pending:null,attempts:{},restDone:false,reloads:0};}
function validState(s){return s&&s.version===CONFIG.version&&Array.isArray(s.order)&&s.order.length===20&&Array.isArray(s.rows)&&s.rows.length<=20&&s.rows.every((r,i)=>r.video_id===s.order[i].id);}
function saveState(s){localStorage.setItem(STORE_KEY,JSON.stringify(s));}
function getState(){const raw=localStorage.getItem(STORE_KEY);if(!raw)return null;const s=JSON.parse(raw);if(!validState(s))throw Error('本地记录与实验版本不一致，请联系研究人员，勿清理浏览器数据。');return s;}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function csvText(headers,rows){
  const quote=value=>{let s=value==null?'':String(value);
    // Prevent spreadsheet formula injection from free-text input.
    if(typeof value==='string'&&/^[\s]*[=+\-@]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';};
  return '\uFEFF'+[headers.map(quote).join(','),...rows.map(r=>headers.map(k=>quote(r[k])).join(','))].join('\r\n');
}
function downloadFile(name,content){
  const blob=new Blob([content],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function rowsForExport(s){
  return s.rows.map(r=>({participant_id:s.id,age:s.profile.age,sex:s.profile.sex,
    college_student:s.profile.college,alipay_account:s.profile.alipay,
    experiment_version:s.version,session_created:s.created,device_user_agent:s.profile.ua,...r}));
}
const HEADERS=['participant_id','age','sex','college_student','alipay_account','experiment_version','session_created','device_user_agent','block','trial_order','video_id','condition','awe','sadness','happiness','anxiety','arousal','video_started_at','video_ended_at','video_duration_s','played_s','playback_wall_s','hidden_count','hidden_s','buffer_count','buffer_s','playback_attempts','seek_count','rating_hidden_count','rating_rt_ms','rating_submitted_at','viewport_width','viewport_height','reload_count'];
function exportData(s){
  const suffix=s.rows.length===20?'complete':'partial_'+s.rows.length;
  downloadFile('Awe_'+s.id+'_'+suffix+'.csv',csvText(HEADERS,rowsForExport(s)));
}
function visibilityTracker(onHidden=()=>{}){
  let count=0,ms=0,hiddenAt=document.hidden?performance.now():null;
  if(hiddenAt!==null)count++;
  function change(){
    if(document.hidden){if(hiddenAt===null){count++;hiddenAt=performance.now();}onHidden();}
    else if(hiddenAt!==null){ms+=performance.now()-hiddenAt;hiddenAt=null;}
  }
  document.addEventListener('visibilitychange',change);
  return ()=>{document.removeEventListener('visibilitychange',change);return {count,seconds:Math.round((ms+(hiddenAt===null?0:performance.now()-hiddenAt))/10)/100};};
}
function seconds(n){return Math.round(n*100)/100;}

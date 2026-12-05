/* Local-only video export: no server, no uploads. */
(() => {
  if (readonly) return;
  let session=null, preparing=false, output=null, objectURL='';
  const button=document.createElement('button');
  button.id='videoExport';button.className='pill';button.textContent='生成视频（发国内）';
  document.querySelector('#controls .bar').append(button);
  document.getElementById('app').insertAdjacentHTML('beforeend', '<div id="videoPanel" class="veil" hidden><div class="panel"><h2>圣诞树视频</h2><p id="videoStatus" role="status"></p><video id="videoPreview" playsinline controls preload="metadata" style="display:none;width:100%;max-height:45dvh;border-radius:8px"></video><progress id="videoProgress" max="1" value="0" style="width:100%;accent-color:#f7b6d7"></progress><div class="bar"><button id="videoSend" class="pill primary" disabled>直接发送视频</button><button id="videoSave" class="pill" disabled>保存视频</button><button id="videoClose" class="pill">关闭</button></div><p>视频包含完整开场、照片和结尾，接收者无需打开网页。照片只在本机处理。</p></div></div>');
  const status=t=>$('videoStatus').textContent=t;
  const formats=['video/mp4;codecs=avc1.42001f','video/mp4','video/webm;codecs=vp8','video/webm'];
  function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});}
  function restore(s){
    session=null;ready=s.previous.ready;start=s.previous.start;last=performance.now();ang=s.previous.ang;angGoal=s.previous.angGoal;scatter=s.previous.scatter;target=s.previous.target;
    $('gift').classList.toggle('hidden',ready);$('skip').hidden=ready;$('controls').classList.toggle('visible',ready);$('greeting').classList.toggle('visible',ready);$('code').classList.toggle('visible',ready);$('exportBtn').hidden=!ready;$('toggle').textContent=target?'聚拢星光':'散开星光';
    button.disabled=false;
  }
  function card(g,img,x,y,maxW,maxH,a){
    if(a<=0)return;const k=Math.min(maxW/img.naturalWidth,maxH/img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k,pad=Math.max(2,Math.min(maxW,maxH)*.018);
    g.save();g.globalAlpha=a;g.shadowColor='#ffb2db';g.shadowBlur=12;g.fillStyle='#fff0f7';g.fillRect(x-w/2-pad,y-h/2-pad,w+pad*2,h+pad*2);g.shadowBlur=0;g.drawImage(img,x-w/2,y-h/2,w,h);g.restore();
  }
  function paint(s,t){
    const g=s.g,w=s.w,h=s.h;g.setTransform(s.out.width/w,0,0,s.out.height/h,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    g.fillStyle=s.bg;g.fillRect(0,0,w,h);g.drawImage(canvas,0,0,w,h);
    if(t<.58){g.save();g.globalAlpha=1-smooth(.34,.58,t);g.drawImage(s.gift,w*.5-37,h*.5-37,74,74);g.restore();}
    if(t>11.5){g.save();g.textAlign='center';g.globalAlpha=smooth(11.5,12.6,t);g.fillStyle='#f5c7df';g.font='italic '+Math.max(24,Math.min(w*.08,46))+'px Georgia,serif';g.fillText('Merry Christmas',w/2,h*.115,w*.92);g.restore();}
    const show=smooth(14.3,15.7,t)*(1-smooth(s.endPhotos,s.endPhotos+1.0,t));
    if(show>0){
      const n=s.images.length,cols=Math.min(3,n),rows=Math.ceil(n/cols),cellW=Math.min(w*.29,130),cellH=Math.min(h*.135,cellW*1.13);
      const galleryAlpha=show*(1-.78*smooth(16.4,17,t)+.78*smooth(s.endPhotos-.45,s.endPhotos,t));
      for(let i=0;i<n;i++){let col=i%cols,row=Math.floor(i/cols);card(g,s.images[i],w/2+(col-(cols-1)/2)*cellW,h*.50+(row-(rows-1)/2)*cellH,cellW*.86,cellH*.88,galleryAlpha);}
      if(t>=17&&t<s.endPhotos){const u=(t-17)/2.1,i=Math.min(n-1,Math.floor(u)),f=u-i,fade=smooth(0,.16,f)*(1-smooth(.86,1,f));g.save();g.fillStyle='#09060c';g.globalAlpha=.62*fade;g.fillRect(0,0,w,h);g.restore();card(g,s.images[i],w/2,h*.50,w*.82,h*.57,fade);g.save();g.globalAlpha=fade;g.fillStyle='#f5c7df';g.textAlign='center';g.font='12px system-ui';g.fillText((i+1)+' / '+n,w/2,h*.85);g.restore();}
    }
  }
  function finish(s){
    if(session!==s)return;restore(s);
    try{if(s.rec.state!=='inactive')s.rec.stop();}catch(e){status('录制失败，请重新打开 Safari。');}
  }
  const originalFrame=frame;
  frame=function(now){
    const s=session;let t=0;
    if(s){t=Math.max(0,(now-s.started)/1000);if(W!==s.w||H!==s.h){s.cancel=true;finish(s);status('屏幕尺寸改变，请重新生成视频。');}else{target=t>=14&&t<s.endPhotos?1:0;scatter=smooth(14,15.8,t)*(1-smooth(s.endPhotos,s.endPhotos+2.6,t));}}
    originalFrame(now);
    if(session!==s||!s)return;
    if(now-s.lastPaint>=1000/25){s.lastPaint=now;paint(s,t);$('videoProgress').value=Math.min(1,t/s.duration);status('正在生成视频 '+Math.round(100*Math.min(1,t/s.duration))+'%，请保持 Safari 在前台。');}
    if(t>=s.duration)finish(s);
  };
  async function generate(){
    if(session||preparing)return;if(!photos.length){manager();return;}
    $('videoPanel').hidden=false;$('videoPreview').style.display='none';$('videoPreview').removeAttribute('src');$('videoProgress').value=0;$('videoSend').disabled=true;$('videoSave').disabled=true;output=null;
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL='';}
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){status('此浏览器不支持视频导出。请用 Safari 打开；也可使用 iPhone 自带屏幕录制。');return;}
    preparing=true;button.disabled=true;status('正在读取照片…');
    try{
      if(camActive)await stopCamera();
      closePhoto();$('manager').hidden=true;$('sharePanel').hidden=true;
      const images=await Promise.all(photos.slice(0,MAX_PHOTOS).map(loadImage));
      const svg=new XMLSerializer().serializeToString($('gift').querySelector('svg'));
      const gift=await loadImage('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
      const w=W,h=H,out=document.createElement('canvas'),ratio=Math.min(1.6,(w>=h?1280:720)/w,(w>=h?720:1280)/h);
      out.width=Math.max(2,Math.floor(w*ratio/2)*2);out.height=Math.max(2,Math.floor(h*ratio/2)*2);
      const g=out.getContext('2d',{alpha:false});g.setTransform(out.width/w,0,0,out.height/h,0,0);
      const bg=g.createRadialGradient(w*.5,h*.7,0,w*.5,h*.7,h*.72);bg.addColorStop(0,'#1c101d');bg.addColorStop(1,'#07050a');g.fillStyle=bg;g.fillRect(0,0,w,h);
      const media=out.captureStream(24),mime=formats.find(x=>MediaRecorder.isTypeSupported(x));let rec;
      try{rec=new MediaRecorder(media,mime?{mimeType:mime,videoBitsPerSecond:2400000}:{videoBitsPerSecond:2400000});}catch(e){media.getTracks().forEach(t=>t.stop());throw e;}
      const s={out,g,bg,w,h,images,gift,media,rec,chunks:[],previous:{ready,start,ang,angGoal,scatter,target},endPhotos:17+images.length*2.1,duration:17+images.length*2.1+4.5,started:0,lastPaint:0,cancel:false};
      rec.ondataavailable=e=>{if(e.data.size)s.chunks.push(e.data);};
      rec.onerror=()=>{s.cancel=true;finish(s);status('录制出错，请重新尝试。');};
      rec.onstop=()=>{media.getTracks().forEach(t=>t.stop());if(s.cancel)return;
        const type=(rec.mimeType||s.chunks[0]?.type||mime||'video/webm').split(';')[0];
        const ext=type.includes('mp4')?'mp4':'webm';
        output=new File(s.chunks,'Pink-Christmas.'+ext,{type});
        if(!output.size){status('录制未生成有效文件，请重试。');return;}
        objectURL=URL.createObjectURL(output);$('videoPreview').src=objectURL;$('videoPreview').style.display='block';$('videoProgress').value=1;$('videoSave').disabled=false;$('videoSend').disabled=!(navigator.share&&navigator.canShare?.({files:[output]}));
        status('已生成 '+images.length+' 张照片的 '+ext.toUpperCase()+' 视频（'+(output.size/1048576).toFixed(1)+' MB）。'+(ext==='mp4'?'可以保存后发微信。':'若接收方不支持 WebM，可使用 iPhone Safari 生成 MP4。'));
      };
      ready=false;scatter=target=ang=angGoal=0;start=last=performance.now();s.started=start;session=s;$('gift').classList.remove('hidden');$('greeting').classList.remove('visible');$('code').classList.remove('visible');$('controls').classList.remove('visible');paint(s,0);
      try{rec.start(1000);}catch(e){s.cancel=true;restore(s);media.getTracks().forEach(t=>t.stop());throw e;}
      status('正在录制完整动画，请保持 Safari 在前台。');
    }catch(e){status('视频生成失败：'+(e.message||'浏览器暂不支持')+'。可使用 iPhone 自带屏幕录制。');button.disabled=false;}finally{preparing=false;}
  }
  button.onclick=generate;
  $('videoSave').onclick=()=>{if(!output)return;const a=document.createElement('a');a.href=objectURL;a.download=output.name;document.body.append(a);a.click();a.remove();};
  $('videoSend').onclick=()=>{if(!output||!navigator.share)return;navigator.share({files:[output],title:'Merry Christmas'}).catch(e=>{if(e.name!=='AbortError')status('系统分享失败，请保存视频后发送。');});};
  $('videoClose').onclick=()=>{if(preparing)return;if(session){session.cancel=true;finish(session);}$('videoPreview').pause();$('videoPanel').hidden=true;};
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&session){session.cancel=true;finish(session);status('录制已中断，请保持页面在前台后重新生成。');}});
})();

// Plays the supplied lossless idle pack; only current and next mobile pages stay decoded.
const KY_VAN_DETAIL_FRAME = Object.freeze({
 width: 260, height: 402, sourceWidth: 432, sourceHeight: 668,
 sourceFootX: 216, sourceFootY: 657
});
function startKyVanDetailIdle(){
 cancelAnimationFrame(_lucDetailRaf);
 const cv=document.getElementById('kyVanDetailIdle');if(!cv)return;
 const images=new Map(),dpr=Math.min(2,window.devicePixelRatio||1);
 const width=KY_VAN_DETAIL_FRAME.width,height=KY_VAN_DETAIL_FRAME.height;
 cv.width=width*dpr;cv.height=height*dpr;
 const context=cv.getContext('2d'),started=performance.now();
 function getPage(page){
  if(!images.has(page)){const image=new Image();image.decoding='async';image.src='assets/characters/ky-van/idle-authored-'+page+'.webp';images.set(page,image);}
  return images.get(page);
 }
 function tick(){
  if(!cv.isConnected){images.clear();return;}
  let elapsed=(performance.now()-started)%KY_VAN_DETAIL_META.durationMs,frame=0;
  for(;frame<KY_VAN_DETAIL_META.frameDurationsMs.length-1;frame++){if(elapsed<KY_VAN_DETAIL_META.frameDurationsMs[frame])break;elapsed-=KY_VAN_DETAIL_META.frameDurationsMs[frame];}
  const page=Math.floor(frame/9),next=(page+1)%4,image=getPage(page);getPage(next);
  for(const key of images.keys())if(key!==page&&key!==next)images.delete(key);
  if(image.complete&&image.naturalWidth>0){
   context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,width,height);
   const local=frame%9,scale=width/KY_VAN_DETAIL_FRAME.sourceWidth;
   const drawX=width/2-KY_VAN_DETAIL_FRAME.sourceFootX*scale;
   const drawY=height-KY_VAN_DETAIL_FRAME.sourceFootY*scale;
   context.drawImage(image,(local%3)*432,Math.floor(local/3)*668,432,668,drawX,drawY,width,KY_VAN_DETAIL_FRAME.sourceHeight*scale);
  }
  _lucDetailRaf=requestAnimationFrame(tick);
 }
 tick();
}


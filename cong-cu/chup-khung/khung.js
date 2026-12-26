// dán vào trang clip Flow (cửa sổ 1920 điểm, dpr 1). __k: tờ dáng người 1440x840, zoom [0,0,1176,686], tách tach3.py. __f: khung gốc 1280x720, zoom [0,0,1045,588], tách tach-net.py (loc.sh gọi sẵn)
window.__v=()=>[...document.querySelectorAll('video')].filter(x=>x.videoWidth>=1280).sort((a,b)=>b.getBoundingClientRect().width-a.getBoundingClientRect().width)[0];
window.__w=async()=>{for(let i=0;i<40;i++){const v=__v();if(v&&v.readyState>=2)return true;await new Promise(r=>setTimeout(r,500))}return false};
window.__s=async f=>{const v=__v();v.pause();const t=(f+.5)/24;if(Math.abs(v.currentTime-t)>.001)await new Promise(r=>{const h=()=>{v.removeEventListener('seeked',h);r()};v.addEventListener('seeked',h);v.currentTime=t;setTimeout(h,3000)});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return v};
window.__cv=(w,h)=>{let c=document.getElementById('__sheet');if(!c){c=document.createElement('canvas');c.id='__sheet';document.body.appendChild(c)}if(c.width!=w||c.height!=h){c.width=w;c.height=h}c.style.cssText=`position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:2147483647`;return c.getContext('2d')};
window.__d=async(a,step,x0,y0,sh,cols)=>{const g=__cv(1440,840),w=1440/cols;for(let i=0;i<cols*2;i++){const f=a+i*step;if(f>95)break;const v=await __s(f);const sw=w*sh/420;g.drawImage(v,x0,y0,sw,sh,(i%cols)*w,(i/cols|0)*420,w,420)}return a};
window.__f=async(k,f)=>{const v=await __s(f),g=__cv(1280,720);g.drawImage(v,0,0,1280,720);const n=k*128+f;for(let i=0;i<9;i++){g.fillStyle=(n>>i)&1?'#fff':'#000';g.fillRect(i*8,0,8,4)}return f};

// __k dùng __d để vẽ tờ rồi thêm mã ô ở góc. __k(số clip, khung đầu, bước, x0, y0, sh, cột)
window.__k=async(k,a,step,x0,y0,sh,cols)=>{await __d(a,step,x0,y0,sh,cols);const g=__cv(1440,840),b=[1];const p=(v,n)=>{for(let i=0;i<n;i++)b.push((v>>i)&1)};p(k,6);p(a,7);p(step,3);p(cols,2);b.push(1);b.forEach((x,i)=>{g.fillStyle=x?'#fff':'#000';g.fillRect(i*8,0,8,4)});return a};

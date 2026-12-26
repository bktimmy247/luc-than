import {readFileSync as r,writeFileSync as w} from 'node:fs';const f='@REPO@/src/ui/folded/splus-runtime-v1-head.html';
const s=r(f,'utf8'),p=r('/tmp/payload.js','utf8'),a=s.indexOf('>')+1,b=s.indexOf('</script>');w(f,s.slice(0,a)+p+s.slice(b));console.log('fold',s===s.slice(0,a)+p+s.slice(b)?'same':'updated');

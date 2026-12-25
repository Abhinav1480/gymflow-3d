export function imagePage(label: boolean) {
  const data = label ? require('./ocrData') : null;
  return `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'; style-src 'unsafe-inline'">
<style>body{background:#202222;color:#c2ff39;margin:0;text-align:center;font:600 16px/46px sans-serif}input{position:absolute;inset:0;opacity:0;width:100%}</style>
Choose from gallery<input aria-label="Choose from gallery" type=file accept="image/*">
<script>
const send=o=>ReactNativeWebView.postMessage(JSON.stringify(o)), picker=document.querySelector('input');
picker.onchange=async()=>{
 const file=picker.files[0];if(!file)return;
 const reader=new FileReader();
 reader.onerror=()=>send({error:'Cannot open this photo. Choose a local JPEG or PNG.'});
 reader.onload=()=>processPhoto(reader.result);
 reader.readAsDataURL(file);
};
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function unpack(s){return new Uint8Array(await new Response(new Blob([bytes(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
async function read(jpg){
 const init=new Function(new TextDecoder().decode(await unpack('${data?.core ?? ''}'))+'\\nreturn TesseractCore')();
 const m=await init();
 m.FS.writeFile('/eng.traineddata',await unpack('${data?.english ?? ''}'));
 const api=new m.TessBaseAPI();
 try{
 if(api.Init(null,'eng',1,null)!==0)throw Error('English model unavailable');
 api.SetVariable('tessedit_pageseg_mode','6');
 m.FS.writeFile('/input',bytes(jpg));
 if(api.SetImageFile(1,0)===1)throw Error('Cannot decode label');
 const text=api.GetUTF8Text();
 send({text,score:api.MeanTextConf()});
 }finally{api.End();m.destroy(api)}
}
async function processPhoto(url){
 picker.disabled=true;send({busy:true});
 try{
 const im=new Image();im.src=url;await im.decode();
 const w=im.width,h=im.height;
 if(Math.min(w,h)<150)return send({error:'Image too small. Move closer and retry.'});
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
 function crop(x,y,f,max){
 const k=Math.min(1,max/(Math.max(w,h)*f));
 c.width=Math.round(w*f*k);c.height=Math.round(h*f*k);
 g.drawImage(im,x*w,y*h,w*f,h*f,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.92).split(',')[1]
 }
 const thumb=crop(0,0,1,480),p=g.getImageData(0,0,c.width,c.height).data;
 let energy=0;
 for(let i=5;i<p.length-4;i+=4)if(Math.floor(i/4)%c.width>0&&Math.floor(i/4)%c.width<c.width-1)energy+=(2*p[i]-p[i-4]-p[i+4])**2;
 if(energy*4/p.length<9)return send({error:'Too little detail. Hold steady in brighter light and refocus.'});
 send({thumb});
 if(${label})await read(crop(0,0,1,1800));
 else send({images:[crop(0,0,1,700),...[0,.4].flatMap(x=>[0,.4].map(y=>crop(x,y,.6,450)))]});
 }catch(e){send({error:'Image processing failed. Try a clear JPEG or enter details manually. '+String(e).slice(0,90)})}
 finally{URL.revokeObjectURL(url)}
}
send({ready:true})
</script>`;
}

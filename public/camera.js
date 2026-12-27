// A live stream is requested only when the reader presses Open camera.
(() => {
 const dialog=$('camera'), live=$('live'), still=$('still'), snap=$('snap'), help=$('camHelp');
 const hint='Place the page in good light and keep all four corners in view.';
 let generation=0;
 function stop(){
   generation++;
   live.srcObject?.getTracks().forEach(t=>t.stop());
   live.srcObject=null;
   live.hidden=true;
 }
 function reset(){
   stop();
   still.width=still.height=0;
   still.hidden=$('retake').hidden=$('usePhoto').hidden=true;
   $('choosePhoto').hidden=snap.hidden=snap.disabled=false;
   snap.textContent='Open camera';
   help.textContent=hint;
 }
 $('scan').onclick=()=>{reset();dialog.showModal()};
 dialog.addEventListener('close',reset);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden && dialog.open && !live.hidden)reset();
 });
 window.addEventListener('pagehide',reset);
 $('choosePhoto').onclick=()=>$('photo').click();
 for(const id of ['phone','photo']){
   $(id).onchange=e=>{
     const file=e.target.files[0];e.target.value='';
     if(file){dialog.close();loadFile(file)}
   };
 }
 async function open(){
   reset();
   if(!navigator.mediaDevices?.getUserMedia){
     help.textContent='Use the camera or select an existing photo on your device.';
     $('phone').click();return;
   }
   const token=generation;
   snap.disabled=true;help.textContent='Allow camera access to take a photo, or choose an existing photo.';
   try{
     const stream=await navigator.mediaDevices.getUserMedia({
       audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}}
     });
     if(!dialog.open||token!==generation||document.hidden){
       stream.getTracks().forEach(t=>t.stop());return;
     }
     live.srcObject=stream;live.hidden=false;
     await live.play();
     if(token!==generation)return;
     snap.textContent='Take photo';help.textContent=hint;
   }catch{
     if(token!==generation)return;
     reset();help.textContent='Camera unavailable. Check your camera permission or choose a saved photo.';
   }finally{if(token===generation)snap.disabled=false}
 }
 snap.onclick=()=>{
   if(!live.srcObject)return open();
   if(!live.videoWidth)return;
   still.width=live.videoWidth;still.height=live.videoHeight;
   still.getContext('2d').drawImage(live,0,0);
   stop();
   still.hidden=$('retake').hidden=$('usePhoto').hidden=false;
   snap.hidden=$('choosePhoto').hidden=true;
   help.textContent='Is the whole page sharp and readable?';
   $('usePhoto').focus();
 };
 $('retake').onclick=open;
 $('usePhoto').onclick=()=>{
   const token=generation;
   still.toBlob(blob=>{
     if(!dialog.open||token!==generation)return;
     if(!blob){help.textContent='Please retake the photo.';return}
     dialog.close();loadFile(new File([blob],'page.jpg',{type:'image/jpeg'}));
   },'image/jpeg',.94);
 };
})();

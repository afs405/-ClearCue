const $=id=>document.getElementById(id);
const icons={
 shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z M8 12l3 3 5-6',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 text:'M5 3h14v18H5z M9 8h6M9 12h6M9 16h4',
 upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
 down:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 arrow:'M3 12h17m-6-6 6 6-6 6'
};
document.querySelectorAll('i[data-i]').forEach(el=>{
 el.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="'+icons[el.dataset.i]+'"/></svg>';
});
const demo=document.documentElement.hasAttribute("data-demo");
const sample=['Dear Alex,','Your annual parking permit expires on 30 September 2027.','You are required to remit payment of £45 no later than 20 September 2027 to renew your permit. You must provide proof of address with your application.','If your payment is late, you may have to pay an additional fee of £10.','Kind regards,\nParking Services'].join('\n\n');
const src=$('source'), notice=t=>$('notice').textContent=t;
let busy=false;
async function run(fn,where=$('notice')){
 if(busy)return;
 busy=true;notice('');where.textContent='Working…';
 $('editor').inert=true;$('mode').disabled=true;$('ask').inert=true;
 try{await fn();notice('')}catch(e){where.textContent=e.message}
 finally{busy=false;$('editor').inert=false;$('mode').disabled=false;$('ask').inert=false}
}
async function api(route,body){
 if(demo){
  if(route==='extract')throw Error('For PDFs, download ClearCue. You can also paste the text here.');
  if(!window.ClearCueOffline)throw Error('The reader has not loaded. Please refresh this page.');
  if(route==='ask')return {answer:ClearCueOffline.answer(body.text,body.question)};
  return ClearCueOffline.analyze(body.text);
 }
 const pdf=route==='extract';
 const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':pdf?'application/pdf':'application/json'},body:pdf?body:JSON.stringify(body)});
 const data=await r.json();if(!r.ok)throw Error(data.error);return data;
}
function tab(upload){
 $('paste').setAttribute('aria-pressed',!upload);$('upload').setAttribute('aria-pressed',upload);
 src.hidden=upload;$('drop').hidden=!upload;$('go').hidden=upload;
 $('count').hidden=upload;$('clear').hidden=upload||!src.value;notice('');
}
function count(){
 let n=src.value.trim().split(/\s+/).filter(Boolean).length;
 $('count').textContent=n+' word'+(n===1?'':'s');$('clear').hidden=!src.value;notice('');
}
function fill(value){
 if(!value.trim())throw Error('No readable text found.');
 if(value.length>100000)throw Error('Choose a document under 100,000 characters.');
 if(src.value.trim()&&!confirm('Replace the text in the editor?'))return;
 tab(false);src.value=value;count();src.scrollTop=0;
}
$('paste').onclick=()=>{tab(false);src.focus()};
$('upload').onclick=()=>tab(true);
const examples=[
 sample,
 'Dear Jordan,\n\nYour appointment is on 14 April 2027 at 10:30 am. Please arrive 15 minutes prior to your appointment. Bring your booking confirmation.\n\nIf you need to cancel, please contact us at least 24 hours in advance.',
 'Dear Sam,\n\nWe are writing to inform you that your refund of £68 has been approved. The money will reach your account within 5 working days. You do not need to apply again. Please contact us if the money has not arrived by 12 May 2027.'
];
$('sample').onclick=()=>$('examples').showModal();
document.querySelectorAll('[data-example]').forEach(button=>button.onclick=()=>{
 $('examples').close();fill(examples[Number(button.dataset.example)]);src.focus();
});
function compare(show){
 $('before').hidden=!show;
 $('compare').setAttribute('aria-pressed',String(show));
 $('compare').textContent=show?'Show summary only':'Compare with original';
 $('comparison').classList.toggle('split',show);
 document.querySelector('#results details').hidden=show;
}
$('compare').onclick=()=>compare($('before').hidden);

src.oninput=count;
$('clear').onclick=()=>{src.value='';count();src.focus()};
$('drop').onclick=()=>$('file').click();
function loadFile(file){
 if(!file)return;
 run(async()=>{
 if(file.size>10485760)throw Error('Choose a file under 10 MB.');
 if(/\.pdf$/i.test(file.name))fill((await api('extract',file)).text);
 else if(/\.txt$/i.test(file.name))fill(await file.text());
 else throw Error('Choose a PDF or TXT file.');
 });
}
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
$('editor').ondragover=e=>e.preventDefault();
$('editor').ondrop=e=>{e.preventDefault();loadFile(e.dataTransfer.files[0])};
function add(parent,tag,text){
 const el=document.createElement(tag);el.textContent=text||'';parent.append(el);return el;
}
function display(data,ai){
 const report=$('report');report.replaceChildren();
 function section(title,items){
 if(!items?.length)return;
 const box=add(report,'section');box.className='card';add(box,'h3',title);
 if(typeof items==='string')add(box,'p',items);
 else{const list=add(box,'ul');items.forEach(item=>add(list,'li',item))}
 }
 section('In brief',data.summary);section('What to do next',data.actions);
 section('Dates and time limits',data.dates);section('Money mentioned',data.money);
 section('Things to check',data.cautions);
 section('Words explained',data.glossary.map(g=>g.term+' — '+g.meaning));
 $('verbatim').textContent=src.value;compare(false);$('original').textContent=src.value;$('answer').textContent='';$('question').value='';
 $('method').textContent=(ai?'AI summary':'Local summary from selected sentences')+' · Check important details against the original.';
 $('results').hidden=false;$('start').hidden=true;document.querySelector('#results h2').focus();window.scrollTo(0,0);
}
$('go').onclick=()=>run(async()=>{
 if(demo && src.value.length>100000)throw Error('Please limit text to 100,000 characters.');
 if(!src.value.trim())throw Error('Paste text, upload a file or try the sample first.');
 const useAI=$('ai').checked;
 display(await api('analyze',{text:src.value,useAI}),useAI);
});
$('ask').onsubmit=e=>{
 e.preventDefault();
 run(async()=>{
 const data=await api('ask',{text:src.value,question:$('question').value,useAI:$('ai').checked});
 $('answer').textContent=data.answer;
 },$('answer'));
};
$('back').onclick=()=>{
 if(busy)return;
 stopReading();$('start').hidden=false;$('results').hidden=true;
 for(const id of ['report','original','answer','verbatim'])$(id).replaceChildren();
 $('question').value='';src.focus();notice('');window.scrollTo(0,0);
};
const notes=()=>[$('method').textContent,$('report').innerText,$('answer').innerText].join('\n\n');
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([notes()],{type:'text/plain'}));
 a.download='ClearCue-notes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
let reading=false;
const speech=window.speechSynthesis,listen=$('listen'),label=listen.innerHTML;
function stopReading(){reading=false;speech?.cancel();listen.innerHTML=label}
listen.onclick=()=>{
 if(reading)return stopReading();
 const voices=speech?.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));
 if(!voices?.length){alert('No local English voice found. Install a voice in your device settings or try another browser.');return}
 reading=true;listen.textContent='Stop reading';
 const parts=notes().match(/.{1,180}(?:\s|$)|.{1,180}/g)||[];
 function next(){
 if(!reading||!parts.length)return stopReading();
 const u=new SpeechSynthesisUtterance(parts.shift());u.voice=voices.find(v=>v.lang==='en-GB')||voices[0];u.rate=.92;
 u.onend=next;u.onerror=stopReading;speech.speak(u)
 }
 next();
};
speech?.getVoices();window.onpagehide=stopReading;
$('readset').onclick=()=>$('settings').showModal();
$('mode').onclick=()=>$('modes').showModal();
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.parentNode.close());
$('ai').checked=false;
$('ai').onchange=()=>{
 const ai=$('ai').checked;
 $('mode').querySelector('span').textContent=ai?'AI mode':'Local mode';
 $('privacy').textContent=ai?'AI mode sends your text and questions to OpenAI.':'Your document stays on this computer in local mode.';
 $('modes').close();
};
if(demo){
 $('drop').lastChild.textContent='TXT files · Up to 10 MB';
 $('file').accept='.txt';
 $('modes').querySelectorAll('p')[1].textContent='This demo reads pasted text and TXT files in your browser. Get the desktop version for PDFs and optional OpenAI processing.';
 $('ai').parentNode.hidden=true;
 $('key').replaceChildren();
 const link=add($('key'),'a','Download ClearCue');
 link.href='https://github.com/afs405/-ClearCue/archive/refs/heads/main.zip';
 $('privacy').textContent='This demo processes your text in your browser.';
}else fetch('/api/status').then(r=>r.json()).then(data=>{
 $('ai').disabled=!data.ai;$('key').hidden=data.ai;
}).catch(()=>notice('Start the ClearCue server and refresh this page.'));

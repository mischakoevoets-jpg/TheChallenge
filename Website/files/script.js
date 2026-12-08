var CAT={
'MELK-01':{n:'Melk',e:'🥛',d:5},'BROC-02':{n:'Broccoli',e:'🥦',d:4},'KIPF-03':{n:'Kipfilet',e:'🍗',d:2},
'YOGH-04':{n:'Yoghurt',e:'🥣',d:7},'BROD-05':{n:'Brood',e:'🍞',d:3},'TOMA-06':{n:'Tomaten',e:'🍅',d:6}
};
var FACTS=[
'Ongeveer een derde van al het voedsel dat wordt gemaakt, gaat wereldwijd verloren of wordt weggegooid.',
'SDG 12.3: in 2030 moet de voedselverspilling per persoon in winkels en bij consumenten wereldwijd gehalveerd zijn.',
'“Ten minste houdbaar tot” gaat over kwaliteit, niet over veiligheid. “Te gebruiken tot” wel, vooral bij vlees en vis.',
'FEFO betekent First Expired, First Out: wat het eerst bederft, eet je het eerst. FreshFlow doet die sortering voor je.',
'Een koelkast staat ideaal rond 4 °C en nooit warmer dan 7 °C. Daarboven bederft eten sneller.',
'In een studentenhuis koopt vaak iedereen apart in, waardoor niemand ziet wat er al ligt. Precies dat lost FreshFlow op.'
];
var $=function(i){return document.getElementById(i)};
var inv=[],stats={saved:0,waste:0},mode='add';
function load(){try{var a=JSON.parse(localStorage.getItem('ff_inv')||'[]');if(Array.isArray(a))inv=a;var s=JSON.parse(localStorage.getItem('ff_st')||'null');if(s)stats=s}catch(e){}}
function save(){try{localStorage.setItem('ff_inv',JSON.stringify(inv));localStorage.setItem('ff_st',JSON.stringify(stats))}catch(e){}}
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function left(exp){var t=new Date();t.setHours(0,0,0,0);return Math.round((new Date(exp+'T00:00:00')-t)/864e5)}
function say(t){$('msg').textContent=t}
function render(){
  inv.sort(function(a,b){return a.exp<b.exp?-1:a.exp>b.exp?1:0});
  var h='';
  inv.forEach(function(it){
    var p=CAT[it.code],d=left(it.exp),c='',t;
    if(d<0){c='b';t='Verlopen'}else if(d===0){c='w';t='Vandaag op!'}else if(d<=2){c='w';t='Nog '+d+' dag'+(d>1?'en':'')}else{t='Nog '+d+' dagen'}
    h+='<div class="card item"><span class="e">'+p.e+'</span><div class="i"><strong>'+p.n+'</strong><small>Houdbaar tot '+it.exp.split('-').reverse().join('-')+'</small></div><span class="badge '+c+'">'+t+'</span><button data-a="eat" data-id="'+it.id+'" title="Opgegeten">✅</button><button data-a="bin" data-id="'+it.id+'" title="Weggegooid">🗑️</button></div>';
  });
  $('list').innerHTML=h||'<div class="card empty">Je koelkast is leeg. Scan een product om te beginnen.</div>';
  $('sIn').textContent=inv.length;$('sSaved').textContent=stats.saved;$('sWaste').textContent=stats.waste;
}
function remove(id,eaten){
  var i=inv.findIndex(function(x){return x.id===id});if(i<0)return;
  var it=inv.splice(i,1)[0];
  if(eaten&&left(it.exp)>=0)stats.saved++;else stats.waste++;
  save();render();
}
function handle(raw){
  var code=String(raw||'').trim().toUpperCase().replace(/^FF:/,'');
  var p=CAT[code];
  if(!p){say('❓ Onbekende code: '+code);return}
  if(mode==='add'){
    var d=new Date();d.setDate(d.getDate()+p.d);
    inv.push({id:Date.now()+Math.random(),code:code,exp:iso(d)});
    say('✅ '+p.e+' '+p.n+' toegevoegd');
  }else{
    var m=inv.filter(function(x){return x.code===code}).sort(function(a,b){return a.exp<b.exp?-1:1})[0];
    if(!m){say('Geen '+p.n.toLowerCase()+' in de voorraad');return}
    remove(m.id,true);say('🍽️ '+p.n+' opgegeten (oudste eerst, FEFO)');return;
  }
  save();render();
}
$('list').addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  remove(parseFloat(b.dataset.id),b.dataset.a==='eat');
});
function setMode(m){mode=m;$('mAdd').className=m==='add'?'on':'';$('mUse').className=m==='use'?'on':'';say('')}
$('mAdd').onclick=function(){setMode('add')};$('mUse').onclick=function(){setMode('use')};
$('manBtn').onclick=function(){handle($('manual').value);$('manual').value=''};
$('manual').addEventListener('keydown',function(e){if(e.key==='Enter')$('manBtn').click()});

var stream=null,raf=0,last='',lastT=0,det=null;
function stop(){cancelAnimationFrame(raf);if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}$('vid').style.display='none';$('scanBtn').textContent='📷 Start camera'}
function tick(){
  var v=$('vid');
  if(!stream)return;
  if(v.readyState>=2){
    var done=function(val){
      var now=Date.now();
      if(val&&(val!==last||now-lastT>2500)){last=val;lastT=now;handle(val)}
    };
    if(det){
      det.detect(v).then(function(r){done(r[0]&&r[0].rawValue);raf=requestAnimationFrame(tick)}).catch(function(){raf=requestAnimationFrame(tick)});
      return;
    }else if(window.jsQR){
      var c=$('cv'),x=c.getContext('2d',{willReadFrequently:true});
      c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);
      var r=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);
      done(r&&r.data);
    }
  }
  raf=requestAnimationFrame(tick);
}
$('scanBtn').onclick=function(){
  if(stream){stop();return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){say('Camera niet beschikbaar. Typ de code of gebruik “Simuleer scan”.');return}
  try{if('BarcodeDetector' in window)det=new BarcodeDetector({formats:['qr_code']})}catch(e){det=null}
  navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(function(s){
    stream=s;var v=$('vid');v.srcObject=s;v.style.display='block';v.play();
    $('scanBtn').textContent='⏹️ Stop camera';say('Houd een QR-code voor de camera…');tick();
  }).catch(function(){say('Geen toegang tot de camera. Typ de code of gebruik “Simuleer scan”.')});
};

function buildQR(){
  var h='';Object.keys(CAT).forEach(function(k){var p=CAT[k];h+='<div class="card qr"><p>'+p.e+' '+p.n+'</p><small>'+k+'</small><div class="c" id="q-'+k+'"></div><br><button data-c="'+k+'">Simuleer scan</button></div>'});
  $('qrs').innerHTML=h;
  Object.keys(CAT).forEach(function(k){try{if(window.QRCode)new QRCode($('q-'+k),{text:'FF:'+k,width:104,height:104})}catch(e){}});
}
$('qrs').addEventListener('click',function(e){var b=e.target.closest('button');if(b)handle(b.dataset.c)});

$('temp').oninput=function(){
  var t=parseFloat(this.value),b=$('tb');$('tv').textContent=t;
  if(t<=5){b.textContent='Prima';b.className='badge'}else if(t<=7){b.textContent='Let op: te warm';b.className='badge w'}else{b.textContent='Alarm: eten bederft sneller';b.className='badge b'}
};
var fi=Math.floor(Math.random()*FACTS.length);
function fact(){$('fact').textContent=FACTS[fi];fi=(fi+1)%FACTS.length}
$('nextFact').onclick=fact;

load();render();buildQR();fact();

var API=window.MPX_API||'',KEY=window.MPX_KEY||'',ME=null,TD=null,NEWK=null;
function api(path,body){return fetch(API+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Key':KEY},body:body?JSON.stringify(body):undefined}).then(function(r){return r.json()})}
function fixP(p){p=p||{};p.best=p.best||{};p.st=p.st||{};p.runs=p.runs||0;return p}
function link(k){return location.origin+location.pathname+'#k='+k}
function ago(t){if(!t)return 'ещё не заходил(а)';var m=Math.round((Date.now()-t)/60000);if(m<60)return m+' мин назад';var h=Math.round(m/60);if(h<48)return h+' ч назад';return Math.round(h/24)+' дн назад'}
function scBy(id){for(var i=0;i<S.length;i++)if(S[i].id===id)return S[i];return null}
function pctOf(a){return a&&a[1]?Math.round(a[0]/a[1]*100):null}
function syncMe(){api('/api/me').then(function(d){
 if(d.error){if(d.error==='Нет доступа'){try{localStorage.removeItem('mp_key')}catch(e){}location.reload()}return}
 ME=d;P=fixP(d.progress);save(P);
 var w=document.getElementById('mpx-who');if(w)w.innerHTML='Вы вошли как <b>'+esc(d.name)+'</b> · прогресс сохраняется на сервере · <button class="lk" data-act="logout">Выйти</button>';
 var t=document.getElementById('mpx-tteam');if(t)t.style.display=d.admin?'':'none';
 if(st.sc===null||st.tab!=='train')render();
}).catch(function(){var w=document.getElementById('mpx-who');if(w)w.textContent='Нет связи с сервером: прогресс пока сохраняется только на этом устройстве.'})}
function sendRun(s,r){var o=outcome(r);
 api('/api/run',{sc:s.id,mode:st.mode,pct:r.pct,trust:st.trust,eth:r.eth,outcome:o[1],ans:st.ans.map(function(a){return{i:a.step,st:s.steps[a.step][0],q:a.q,k:a.k}})}).then(function(d){if(d&&d.progress){P=fixP(d.progress);save(P)}}).catch(function(){})}
function team(){V.innerHTML='<p style="color:var(--mut);font-size:17px">Загружаю статистику команды…</p>';
 api('/api/admin/stats').then(function(d){if(d.error){V.innerHTML='<p>'+esc(d.error)+'</p>';return}TD=d;if(st.tab==='team')teamDraw()}).catch(function(){V.innerHTML='<p>Нет связи с сервером.</p>'})}
function teamDraw(){var d=TD,ms={},stT={},scT={},mis={},wk=0,now=Date.now(),passedAll=0;
 d.members.forEach(function(m){ms[m.id]={m:m,runs:0,ex:[],st:{},passed:{}}});
 d.runs.forEach(function(r){var x=ms[r.mid];if(!x)return;x.runs++;if(now-r.ts<7*864e5)wk++;
  if(r.mode==='exam'){x.ex.push(r.pct);if(r.pct>=80)x.passed[r.sc]=1}
  if(r.mode!=='learn'){scT[r.sc]=scT[r.sc]||[0,0];scT[r.sc][0]+=r.pct;scT[r.sc][1]++}
  var a=[];try{a=JSON.parse(r.ans)||[]}catch(e){}
  a.forEach(function(z){x.st[z.st]=x.st[z.st]||[0,0];x.st[z.st][0]+=z.q;x.st[z.st][1]+=2;stT[z.st]=stT[z.st]||[0,0];stT[z.st][0]+=z.q;stT[z.st][1]+=2;var k=r.sc+'|'+z.i;mis[k]=mis[k]||[0,0];mis[k][1]++;if(z.q<2)mis[k][0]++})});
 Object.keys(ms).forEach(function(i){passedAll+=Object.keys(ms[i].passed).length});
 var act=d.members.filter(function(m){return m.active}).length;
 var h='<div class="pg"><div class="pgc"><div class="v">'+act+'</div>участников с доступом</div><div class="pgc"><div class="v">'+d.runs.length+'</div>разговоров всего</div><div class="pgc"><div class="v">'+wk+'</div>разговоров за 7 дней</div><div class="pgc"><div class="v">'+passedAll+'</div>клиентов сдано на экзамене (от 80%)</div></div>';
 h+='<h2 style="margin-top:22px">Пригласить в тренажёр</h2><div class="tadd"><input id="mpx-nm" placeholder="Имя, например: Анна, менеджер"><label><input type="checkbox" id="mpx-adm"> администратор</label><button class="go" data-act="add">Создать ссылку</button></div>';
 if(NEWK)h+='<div class="tnew"><div>Ссылка для <b>'+esc(NEWK[0])+'</b> готова. Отправьте её лично: по ней человек входит без пароля.</div><input readonly value="'+esc(link(NEWK[1]))+'"><button class="ghost" data-act="copy" data-key="'+NEWK[1]+'">Скопировать ссылку</button></div>';
 h+='<h2 style="margin-top:22px">Команда</h2><div class="tml">';
 d.members.forEach(function(m){var x=ms[m.id],ex=x.ex.length?Math.round(x.ex.reduce(function(a,b){return a+b},0)/x.ex.length):null,weak=null,wv=101;
  Object.keys(x.st).forEach(function(k){var v=pctOf(x.st[k]);if(x.st[k][1]>=6&&v<wv){wv=v;weak=+k}});
  h+='<div class="tm'+(m.active?'':' off')+'"><div class="tmh"><b>'+esc(m.name)+'</b>'+(m.admin?'<span class="tg">админ</span>':'')+(m.active?'':'<span class="tg off">отключён</span>')+(ME&&m.name===ME.name&&m.admin?'':'')+'</div>';
  h+='<div class="tms">Был(а): '+ago(m.last)+' · разговоров: '+x.runs+' · экзаменов: '+x.ex.length+(ex!=null?' · средний экзамен '+ex+'%':'')+' · сдано клиентов: '+Object.keys(x.passed).length+' из '+S.length+'</div>';
  if(weak!=null)h+='<div class="tms">Слабый шаг: <b style="color:var(--gold)">'+(weak+1)+'. '+ST[weak]+'</b> ('+wv+'%)</div>';
  h+='<div class="row" style="justify-content:flex-start;margin-top:8px"><button class="ghost" data-act="copy" data-key="'+m.key+'">Скопировать ссылку входа</button><button class="ghost" data-act="tog" data-id="'+m.id+'">'+(m.active?'Отключить доступ':'Включить доступ')+'</button></div></div>'});
 h+='</div><h2 style="margin-top:22px">Шаги: уровень команды</h2><div class="sk">';
 ST.forEach(function(n,i){var v=pctOf(stT[i]);h+='<div class="ski"><b><span>'+(i+1)+'. '+n+'</span><span>'+(v!=null?v+'%':'·')+'</span></b><div class="bar"><i style="width:'+(v||0)+'%;background:'+tcol(v||0)+'"></i></div></div>'});
 h+='</div><h2>Где ошибаются чаще всего</h2>';
 var ml=Object.keys(mis).filter(function(k){return mis[k][1]>=2&&mis[k][0]>0}).sort(function(a,b){return mis[b][0]/mis[b][1]-mis[a][0]/mis[a][1]||mis[b][0]-mis[a][0]}).slice(0,8);
 if(!ml.length)h+='<p style="color:var(--mut)">Пока мало данных: нужно хотя бы по два ответа на шаг.</p>';else{h+='<ul class="mis">';ml.forEach(function(k){var p=k.split('|'),s=scBy(p[0]),x=s&&s.steps[+p[1]];if(!x)return;h+='<li><b>'+s.em+' '+esc(s.name)+' · шаг '+(x[0]+1)+' «'+esc(x[1])+'»</b><small>Неточных ответов: '+mis[k][0]+' из '+mis[k][1]+'. Ситуация: '+esc(x[2])+'</small><small style="color:var(--gold)">Лучший ответ: «'+esc(x[5][0][0])+'»</small></li>'});h+='</ul>'}
 h+='<h2 style="margin-top:22px">Самые трудные клиенты</h2>';
 var sl=Object.keys(scT).filter(function(k){return scT[k][1]>=2&&scBy(k)}).sort(function(a,b){return scT[a][0]/scT[a][1]-scT[b][0]/scT[b][1]}).slice(0,6);
 if(!sl.length)h+='<p style="color:var(--mut)">Пока мало данных: нужно хотя бы два прохождения в режимах «Тренируюсь» или «Экзамен».</p>';else{h+='<div class="pg">';sl.forEach(function(k){var s=scBy(k);h+='<div class="pgc"><div class="v">'+Math.round(scT[k][0]/scT[k][1])+'%</div>'+s.em+' '+esc(s.name)+' · '+esc(s.role)+'<br><small style="color:var(--mut)">прохождений: '+scT[k][1]+'</small></div>'});h+='</div>'}
 h+='<h2 style="margin-top:22px">Последние разговоры</h2><ul class="feed">';
 var names={};d.members.forEach(function(m){names[m.id]=m.name});var MN={learn:'Учусь',train:'Тренируюсь',exam:'Экзамен'};
 d.runs.slice(0,15).forEach(function(r){var s=scBy(r.sc);h+='<li><b>'+esc(names[r.mid]||'?')+'</b> · '+(s?s.em+' '+esc(s.name):esc(r.sc))+' · '+(MN[r.mode]||r.mode)+' · <b style="color:'+tcol(r.pct)+'">'+r.pct+'%</b> · '+esc(r.outcome||'')+' <small>'+ago(r.ts)+'</small></li>'});
 if(!d.runs.length)h+='<li>Пока нет разговоров.</li>';
 V.innerHTML=h+'</ul>'}
function teamAct(a,b,d){
 if(a==='add'){var n=(document.getElementById('mpx-nm').value||'').trim(),ad=document.getElementById('mpx-adm').checked;if(!n){document.getElementById('mpx-nm').focus();return true}
  b.disabled=true;api('/api/admin/member',{name:n,admin:ad}).then(function(r){if(r.key){NEWK=[n,r.key];team()}else{b.disabled=false;b.textContent=r.error||'Ошибка'}});return true}
 if(a==='copy'){var l=link(d.key);var done=function(){b.textContent='Скопировано ✓'};if(navigator.clipboard)navigator.clipboard.writeText(l).then(done,function(){b.textContent=l});else b.textContent=l;return true}
 if(a==='tog'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Нажмите ещё раз для подтверждения';return true}api('/api/admin/toggle',{id:+d.id}).then(function(){team()});return true}
 if(a==='logout'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Выйти? Без ссылки войти снова не получится. Нажмите ещё раз';return true}try{localStorage.removeItem('mp_key')}catch(e){}location.reload();return true}
 return false}

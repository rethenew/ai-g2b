// 상위 탭(나라장터 / R&D / 기업마당 …)과 목록형 탭 화면.
// 나라장터 탭은 index.html의 기존 화면을 그대로 쓰고, 나머지 탭은 데이터 파일이 SRC에 등록한 목록을 그린다.
// 공개 사이트이므로 데이터 파일에는 공고에 적힌 사실만 넣는다.
//
// 탭 추가: 새 파일(예: etc.js)에서 아래처럼 등록하고, index.html에서 lists.js 앞에 <script>를 한 줄 넣는다.
//   (window.SRC=window.SRC||[]).push({
//     key:'etc', name:'기타 공고',              // 주소의 #etc, 탭 이름
//     h1:'첫 줄', h2:'강조 줄', p:'설명',        // 상단 문구
//     asof:'2026-12-27', note:'목록 아래 설명',
//     groups:['유형1','유형2'],                 // 유형 필터 순서
//     items:[{ id, g:'유형1', t:'제목', o:'기관', url:'원문 주소',
//       due:'2027-01-18T15:00',                // 접수 마감(한국시간, 시각은 생략 가능). 지나면 자동으로 빠진다
//       start:'2027-01-06T10:00',              // 접수 시작. 아직이면 '접수 예정'
//       plan:'접수 2월', at:'2027-02',          // 날짜 미정인 예정 공고: 표시 문구와 정렬용 연월 (due 대신)
//       always:'예산 소진 시까지',               // 상시 접수 (due 대신)
//       amt:'2년 5.2억', q:'신청 자격', s:'요약', d:[['항목','내용']] }]
//   });
(function(){
  var SRC=window.SRC||[], G2B={key:'g2b',name:'나라장터'};
  var nav=document.getElementById('srcNav'), g2b=document.getElementById('viewG2b'), view=document.getElementById('viewList');
  var g2bOnly=[document.getElementById('asof'),document.getElementById('filterBtn')], g2bTitle=document.title;
  var cur=null, F={};          // F[key] = {g:유형, st:상태, q:검색어}
  var STS=[['open','접수 중'],['soon','접수 예정'],['always','상시']];

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  // 시각이 없는 마감은 그날 끝, 시각이 없는 시작은 그날 0시로 본다
  function kst(s,t){ return new Date((s.length>10?s:s+'T'+(t||'23:59'))+':00+09:00'); }
  function md(s){ return s.slice(5,7)+'/'+s.slice(8,10)+(s.length>10?' '+s.slice(11):''); }
  function status(x){
    if(x.always) return 'always';
    if(x.plan||(x.start&&kst(x.start,'00:00')>new Date())) return 'soon';
    return 'open';
  }
  // 남은 날짜는 한국 날짜끼리 센다
  function days(x){
    if(!x.due||status(x)!=='open') return null;
    var today=new Date(Date.now()+9*36e5).toISOString().slice(0,10);
    return Math.round((new Date(x.due.slice(0,10))-new Date(today))/864e5);
  }
  function live(src){
    return src.items.filter(function(x){ return !x.due||kst(x.due)>=new Date(); })
      .sort(function(a,b){ var ka=key(a), kb=key(b); return ka<kb?-1:ka>kb?1:0; });
  }
  // 접수 중(마감순) → 접수 예정(시기순) → 상시
  function key(x){ var s=status(x); return s==='open'?'1'+x.due:s==='soon'?'2'+(x.start||x.at||''):'3'; }

  function pill(attr,val,label,n,on){
    return '<span class="dpill'+(on?' on':'')+'" role="button" tabindex="0" '+attr+'="'+esc(val)+'"><span class="dl">'+esc(label)+'</span><span class="dn">'+n+'</span></span>';
  }
  function row(x){
    var st=status(x), d=days(x), when;
    if(st==='always') when=esc(x.always);
    else if(x.plan) when=esc(x.plan);
    else when=(st==='soon'?md(x.start.slice(0,10))+' 시작<br>':'')+md(x.due)+(d!=null&&d<=14?' <b>D-'+(d<1?'day':d)+'</b>':'');
    return '<div class="lrow"><div class="nm"><span class="trk'+(st==='open'?' top':'')+'">'+STS.filter(function(s){ return s[0]===st; })[0][1]+'</span>'
      +'<span class="tt"><a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.t)+'</a></span>'
      +'<span class="kw">'+esc(x.g)+'</span>'
      +(x.s?'<span class="psum">'+esc(x.s)+'</span>':'')
      +(x.q?'<span class="pq"><b>자격</b>'+esc(x.q)+'</span>':'')
      +(x.d?'<details class="pd"><summary>자세히</summary><dl>'+x.d.map(function(p){ return '<dt>'+esc(p[0])+'</dt><dd>'+esc(p[1])+'</dd>'; }).join('')+'</dl></details>':'')
      +'</div><div class="c-org">'+esc(x.o)+'</div><div class="c-when'+(d!=null&&d<=7?' soon':'')+'">'+when+'</div><div class="lamt">'+esc(x.amt||'공고 확인')+'</div></div>';
  }
  // 검색어를 바꿀 때 입력창이 초기화되지 않도록 목록 부분만 다시 그린다
  function body(src){
    var f=F[src.key], all=live(src), q=f.q.trim().toLowerCase();
    var inG=function(x){ return !f.g||x.g===f.g; }, inS=function(x){ return !f.st||status(x)===f.st; };
    var cnt=function(fn){ return all.filter(fn).length; };
    document.getElementById('lStat').innerHTML=pill('data-st','','전체',cnt(inG),!f.st)
      +STS.map(function(s){ return pill('data-st',s[0],s[1],cnt(function(x){ return inG(x)&&status(x)===s[0]; }),f.st===s[0]); }).join('');
    document.getElementById('lGrp').innerHTML=pill('data-g','','전체',cnt(inS),!f.g)
      +src.groups.map(function(g){ return pill('data-g',g,g,cnt(function(x){ return inS(x)&&x.g===g; }),f.g===g); }).join('');
    var rows=all.filter(function(x){ return inG(x)&&inS(x)&&(!q||[x.t,x.o,x.g,x.s,x.q,x.amt].concat((x.d||[]).map(function(p){ return p.join(' '); })).join(' ').toLowerCase().indexOf(q)>=0); });
    document.getElementById('lCount').innerHTML='<b>'+rows.length+'</b>건 · 접수 중은 마감순';
    document.getElementById('lRows').innerHTML=rows.length
      ?'<div class="tbl"><div class="lrow lth"><div>사업</div><div>기관</div><div>접수</div><div>지원 규모</div></div>'+rows.map(row).join('')+'</div>'
      :'<div class="empty">조건에 맞는 공고가 없습니다.</div>';
  }
  function draw(src){
    var f=F[src.key]=F[src.key]||{g:'',st:'',q:''}, all=live(src);
    var n=function(fn){ return all.filter(fn).length; };
    var kpi=function(k,v,acc){ return '<div class="kpi'+(acc?' acc':'')+'"><div class="k">'+k+'</div><div class="v">'+v+'<small>건</small></div></div>'; };
    view.innerHTML='<section class="hero"><div class="wrap"><h1>'+esc(src.h1)+'<br><em>'+esc(src.h2)+'</em></h1><p>'+esc(src.p)+'</p>'
      +'<div class="hsearch"><span class="hic">◍</span><input id="lq" placeholder="사업명 · 기관 · 내용 검색" autocomplete="off" value="'+esc(f.q)+'"></div></div></section>'
      +'<div class="dstrip"><div class="wrap"><div class="axrow"><div class="axlab">상태</div><div class="sw"><div class="dstripin" id="lStat"></div></div></div>'
      +'<div class="axrow"><div class="axlab">유형</div><div class="sw"><div class="dstripin" id="lGrp"></div></div></div></div></div>'
      +'<section class="ov"><div class="wrap"><div class="kpis">'
      +kpi('전체',all.length,true)+kpi('접수 중',n(function(x){ return status(x)==='open'; }))
      +kpi('7일 내 마감',n(function(x){ var d=days(x); return d!=null&&d<=7; }))+kpi('접수 예정',n(function(x){ return status(x)==='soon'; }))
      +'</div><p class="pnote">'+esc(src.asof)+' 확인 · '+esc(src.note)+' · 마감된 공고는 자동으로 빠집니다</p></div></section>'
      +'<main class="board"><div class="wrap"><div class="listhead"><div class="hstat" id="lCount"></div></div><div id="lRows"></div></div></main>';
    document.getElementById('lq').addEventListener('input',function(){ f.q=this.value; body(src); });
    body(src);
  }
  function route(){
    var k=location.hash.slice(1), src=SRC.filter(function(s){ return s.key===k; })[0]||null;
    if(src===cur&&nav.dataset.ready) return;
    cur=src; nav.dataset.ready='1';
    nav.innerHTML=[G2B].concat(SRC).map(function(s){ var on=s===(src||G2B); return '<a href="#'+s.key+'"'+(on?' class="on" aria-current="page"':'')+'>'+esc(s.name)+'</a>'; }).join('');
    g2b.hidden=!!src; view.hidden=!src;
    g2bOnly.forEach(function(e){ e.hidden=!!src; });
    document.title=src?src.name+' · 리더뉴 INDEX':g2bTitle;
    if(src) draw(src);
    window.scrollTo(0,0);
  }
  function pick(e){
    var p=e.target.closest('.dpill'); if(!p||!cur) return;
    var f=F[cur.key];
    if(p.hasAttribute('data-st')) f.st=p.getAttribute('data-st'); else f.g=p.getAttribute('data-g');
    body(cur);
  }
  view.addEventListener('click',pick);
  view.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('dpill')){ e.preventDefault(); pick(e); } });
  window.addEventListener('hashchange',route);

  // 필터는 데스크톱에서 줄바꿈, 모바일에서 가로 스크롤
  var css=document.createElement('style');
  css.textContent='#viewList .kpis{grid-template-columns:repeat(4,1fr)}'
    +'.lrow{display:grid;grid-template-columns:1fr 140px 118px 150px;gap:14px;align-items:start;padding:15px 4px;border-bottom:1px solid var(--g10)}'
    +'.lrow:last-child{border-bottom:0}.lth>div{font-size:11px;font-weight:800;color:var(--g60);letter-spacing:.06em}'
    +'.lrow .lamt{font-size:13px;font-weight:700;line-height:1.45;word-break:keep-all}.lrow .c-when{word-break:keep-all}'
    +'@media(min-width:761px){#viewList .dstripin{flex-wrap:wrap;cursor:default}}'
    +'@media(max-width:860px){.lrow{grid-template-columns:1fr;gap:4px;padding:14px 2px}#viewList .lrow>div{grid-column:1;grid-row:auto}.lth{display:none}.lrow .c-when::before{content:"접수 "}}'
    +'@media(max-width:760px){#viewList .kpi{padding:8px 9px}}';
  document.head.appendChild(css);
  route();
})();

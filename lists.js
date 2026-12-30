// 상위 탭(나라장터 / R&D / 기업마당 …)과 목록형 탭 화면.
// 나라장터 탭은 index.html의 기존 화면을 그대로 쓰고, 나머지 탭은 데이터 파일이 SRC에 등록한 목록을 그린다.
// 바로 가기 주소: #new/1231 = 그날 정리한 공고만, #new/공고번호 = 그 공고 하나를 펼쳐서. 슬랙 #나라장터 글이 이 주소를 쓴다.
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
//       p:'상위 사업명', k:'업종 무관',         // 선택. k는 대상 필터 값이며 등록할 때 kinds:['업종 무관',…]도 함께 준다
//       amt:'2년 5.2억', q:'신청 자격', s:'요약', d:[['항목','내용']] }]   // 내용의 줄바꿈은 그대로 보인다
//   });
(function(){
  var SRC=window.SRC||[], G2B={key:'g2b',name:'나라장터'};
  var nav=document.getElementById('srcNav'), g2b=document.getElementById('viewG2b'), view=document.getElementById('viewList');
  var g2bOnly=[document.getElementById('asof'),document.getElementById('filterBtn')], g2bTitle=document.title;
  var cur=null, F={};          // F[key] = {g:유형, k:대상, st:상태, q:검색어, n:보이는 건수}
  var STEP=40;
  var STS=[['','전체'],['open','접수 중'],['week','7일 내 마감'],['soon','접수 예정'],['always','상시']];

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
  function key(x){ var s=status(x); return s==='open'?'1'+x.due:s==='soon'?'2'+(x.start||x.at||'9'):old(x)?'4':'3'; }
  // 상시 접수인데 제목 연도가 이듬해 이전이면 연말에 끝났을 수 있다
  function old(x){ var m=/(20\d\d)년/.exec(x.t); return !!m&&+m[1]<2027; }

  function pill(attr,val,label,n,on){
    return '<span class="dpill'+(on?' on':'')+'" role="button" tabindex="0" '+attr+'="'+esc(val)+'"><span class="dl">'+esc(label)+'</span><span class="dn">'+n+'</span></span>';
  }
  function is(x,st){ var d=days(x); return !st||(st==='week'?d!=null&&d<=7:status(x)===st); }
  // 목록을 나누는 소제목
  function band(x){
    var st=status(x), d=days(x);
    if(st==='always') return old(x)?'2026년 상시 사업, 연말에 끝날 수 있음':'상시 접수';
    if(st==='open') return d<=7?'7일 안에 마감':+x.due.slice(5,7)+'월 마감';
    var at=x.start||x.at;
    return at?at.slice(0,4)+'년 '+(+at.slice(5,7))+'월 접수 예정':'시기 미정';
  }
  function when(x){
    var st=status(x), d=days(x), big, sub;
    if(st==='always'){ big='상시'; sub=x.always==='상시 접수'?'':x.always; }
    else if(x.plan){ big='예정'; sub=x.plan; }
    else if(st==='soon'){ big=md(x.start.slice(0,10)); sub='시작, '+md(x.due)+' 마감'; }
    else { big=d<1?'오늘':'D-'+d; sub=md(x.due)+' 마감'; }
    return '<div class="lw'+(st==='open'?(d<=7?' hot':' on'):'')+'"><b>'+esc(big)+'</b><span>'+esc(sub)+'</span></div>';
  }
  function card(x){
    return '<article class="li">'+when(x)+'<div class="lb">'
      +'<div class="lm">'+esc(x.o)+(x.p?' <i>'+esc(x.p)+'</i>':'')+'</div>'
      +'<h3><a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.t)+'</a></h3>'
      +(x.s?'<p class="ls">'+esc(x.s)+'</p>':'')
      +'<dl class="lf"><div'+(x.amt?' class="am"':'')+'><dt>'+(!x.amt||/\d\s*(억|만|원|%)|무료/.test(x.amt)?'금액':'지원')+'</dt><dd>'+esc(x.amt||'공고문에서 확인')+'</dd></div>'
      +(x.q?'<div><dt>신청 자격</dt><dd>'+esc(x.q)+'</dd></div>':'')+'</dl>'
      +'<div class="la">'+(x.d&&x.d.length?'<button type="button" class="lmore" aria-expanded="false">자세히 보기</button>':'')
      +'<a href="'+esc(x.url)+'" target="_blank" rel="noopener">원문 공고</a><span>'+esc(x.g)+(x.k?' · '+esc(x.k):'')+'</span></div>'
      +(x.d&&x.d.length?'<dl class="ld" hidden>'+x.d.map(function(p){ return '<dt>'+esc(p[0])+'</dt><dd>'+esc(p[1])+'</dd>'; }).join('')+'</dl>':'')
      +'</div></article>';
  }
  // 검색어를 바꿀 때 입력창이 초기화되지 않도록 목록 부분만 다시 그린다
  function body(src){
    var f=F[src.key], q=f.q.trim().toLowerCase();
    var all=live(src).filter(function(x){ return !q||[x.id,x.t,x.o,x.g,x.s,x.q,x.amt,x.p,x.k].concat((x.d||[]).map(function(p){ return p.join(' '); })).join(' ').toLowerCase().indexOf(q)>=0; });
    var inG=function(x){ return !f.g||x.g===f.g; }, inK=function(x){ return !f.k||x.k===f.k; }, inS=function(x){ return is(x,f.st); };
    var cnt=function(fn){ return all.filter(fn).length; };
    document.getElementById('lStat').innerHTML=STS.map(function(s){
      return '<button type="button" class="kpi'+(f.st===s[0]?' acc':'')+'" data-st="'+s[0]+'" aria-pressed="'+(f.st===s[0])+'"><span class="k">'+s[1]+'</span><span class="v">'+cnt(function(x){ return inG(x)&&inK(x)&&is(x,s[0]); })+'<small>건</small></span></button>'; }).join('');
    document.getElementById('lGrp').innerHTML=pill('data-g','','전체',cnt(function(x){ return inS(x)&&inK(x); }),!f.g)
      +src.groups.map(function(g){ return pill('data-g',g,g,cnt(function(x){ return inS(x)&&inK(x)&&x.g===g; }),f.g===g); }).join('');
    if(src.kinds) document.getElementById('lKind').innerHTML=pill('data-k','','전체',cnt(function(x){ return inS(x)&&inG(x); }),!f.k)
      +src.kinds.map(function(k){ return pill('data-k',k,k,cnt(function(x){ return inS(x)&&inG(x)&&x.k===k; }),f.k===k); }).join('');
    var rows=all.filter(function(x){ return inG(x)&&inK(x)&&inS(x); }), tot={}, last='';
    rows.forEach(function(x){ var b=band(x); tot[b]=(tot[b]||0)+1; });
    document.getElementById('lCount').innerHTML='<b>'+rows.length+'</b>건 · 마감이 가까운 순';
    document.getElementById('lRows').innerHTML=(rows.slice(0,f.n).map(function(x){
      var b=band(x), h=b===last?'':'<h2 class="lh">'+esc(b)+' <span>'+tot[b]+'건</span></h2>'; last=b; return h+card(x);
    }).join('')||'<div class="empty">조건에 맞는 공고가 없습니다.</div>')
      +(rows.length>f.n?'<button type="button" class="lnext">'+Math.min(STEP,rows.length-f.n)+'건 더 보기 (남은 '+(rows.length-f.n)+'건)</button>':'');
  }
  function draw(src){
    var f=F[src.key]=F[src.key]||{g:'',k:'',st:'',q:'',n:STEP};
    var strip=function(lab,id){ return '<div class="axrow"><div class="axlab">'+lab+'</div><div class="sw"><div class="dstripin" id="'+id+'"></div></div></div>'; };
    view.innerHTML='<section class="hero"><div class="wrap"><h1>'+esc(src.h1)+' <em>'+esc(src.h2)+'</em></h1><p>'+esc(src.p)+'</p>'
      +'<div class="hsearch"><span class="hic">◍</span><input id="lq" placeholder="사업명, 기관, 내용 검색" aria-label="공고 검색" autocomplete="off" value="'+esc(f.q)+'"></div>'
      +'<div class="kpis" id="lStat"></div></div></section>'
      +'<div class="dstrip"><div class="wrap">'+strip('유형','lGrp')+(src.kinds?strip('대상','lKind'):'')+'</div></div>'
      +'<main class="board"><div class="wrap"><div class="listhead"><div class="hstat" id="lCount"></div></div><div id="lRows"></div>'
      +'<p class="pnote">'+esc(src.asof)+' 확인. '+esc(src.note)+'. 마감된 공고는 자동으로 빠집니다.</p></div></main>';
    document.getElementById('lq').addEventListener('input',function(){ f.q=this.value; f.n=STEP; body(src); });
    body(src);
  }
  function route(){
    var h=location.hash.slice(1).split('/'), k=h[0], sub=/^[\w.-]+$/.test(h[1]||'')?h[1]:'', src=SRC.filter(function(s){ return s.key===k; })[0]||null;
    if(src===cur&&nav.dataset.ready&&!sub) return;
    if(src&&sub){
      var day=/^(\d\d)(\d\d)$/.exec(sub), kind=day&&(src.kinds||[]).filter(function(x){ return x===+day[1]+'/'+(+day[2])+' 정리'; })[0];
      F[src.key]={g:'',k:kind||'',st:'',q:day?'':sub,n:STEP};
    }
    cur=src; nav.dataset.ready='1';
    nav.innerHTML=[G2B].concat(SRC).map(function(s){ var on=s===(src||G2B); return '<a href="#'+s.key+'"'+(on?' class="on" aria-current="page"':'')+'>'+esc(s.name)+'</a>'; }).join('');
    g2b.hidden=!!src; view.hidden=!src;
    g2bOnly.forEach(function(e){ e.hidden=!!src; });
    document.title=src?src.name+' · 리더뉴 INDEX':g2bTitle;
    if(src) draw(src);
    var one=sub&&view.querySelectorAll('.lmore'); if(one&&one.length===1) one[0].click();
    window.scrollTo(0,0);
  }
  function pick(e){
    var t=e.target.closest('.dpill,.kpi,.lmore,.lnext'); if(!t||!cur) return;
    var f=F[cur.key];
    if(t.classList.contains('lmore')){
      var d=t.closest('.lb').querySelector('.ld'); d.hidden=!d.hidden;
      t.setAttribute('aria-expanded',String(!d.hidden)); t.textContent=d.hidden?'자세히 보기':'접기'; return;
    }
    if(t.classList.contains('lnext')){ f.n+=STEP; body(cur); return; }
    ['st','g','k'].forEach(function(a){ if(t.hasAttribute('data-'+a)) f[a]=t.getAttribute('data-'+a); });
    f.n=STEP; body(cur);
    // 목록을 내려 보다가 필터를 바꾸면 새 목록의 처음으로 올린다
    var y=view.querySelector('.board').getBoundingClientRect().top+window.scrollY-view.querySelector('.dstrip').offsetHeight-110;
    if(t.classList.contains('dpill')&&window.scrollY>y) window.scrollTo(0,y);
  }
  view.addEventListener('click',pick);
  view.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('dpill')){ e.preventDefault(); pick(e); } });
  window.addEventListener('hashchange',route);

  // 필터는 데스크톱에서 줄바꿈, 모바일에서 가로 스크롤
  var css=document.createElement('style');
  css.textContent=['#viewList .kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-top:20px}',
    '#viewList .kpi{font:inherit;text-align:left;cursor:pointer;color:inherit;display:block}#viewList .kpi .k,#viewList .kpi .v{display:block}',
    '#viewList .kpi:not(.acc):hover{border-color:var(--blue)}#viewList button:focus-visible,#viewList a:focus-visible{outline:2px solid var(--blue);outline-offset:2px}',
    '.lh{font-size:18px;font-weight:700;margin:30px 0 12px}.lh:first-child{margin-top:6px}.lh span{font-size:13px;font-weight:700;color:var(--g60);margin-left:4px}',
    '.li{display:grid;grid-template-columns:112px minmax(0,1fr);gap:22px;background:rgba(255,255,255,.86);border:1px solid rgba(255,255,255,.92);border-radius:20px;padding:22px 24px;margin-bottom:12px;box-shadow:var(--shadow);word-break:keep-all;overflow-wrap:anywhere}',
    '.lw b{display:block;font-size:24px;font-weight:700;line-height:1.2;color:var(--g60);font-variant-numeric:tabular-nums}.lw.on b{color:var(--blue)}.lw.hot b{color:#B42318}',
    '.lw span{display:block;font-size:12.5px;color:var(--g60);margin-top:4px;line-height:1.4}',
    '.lm{font-size:12.5px;color:var(--g60)}.lm i{font-style:normal}.lm i::before{content:"| ";color:var(--g20);margin:0 3px}',
    '.li h3{font-size:17px;font-weight:700;line-height:1.4;margin:3px 0 0}.li h3 a{color:var(--ink);text-decoration:none}.li h3 a:hover{color:var(--blue);text-decoration:underline}',
    '.ls{font-size:14px;color:var(--g80);margin:6px 0 0;line-height:1.55}',
    '.lf{display:grid;gap:5px;margin:12px 0 0}.lf>div{display:grid;grid-template-columns:64px 1fr;gap:8px;font-size:14px;line-height:1.5}.lf dt{color:var(--g60);font-size:13px;line-height:21px}.lf dd{margin:0}.lf .am dd{font-weight:800}',
    '.la{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px}.la button,.la a{font:inherit;font-size:13px;font-weight:700;line-height:1.2;padding:9px 14px;border-radius:12px;border:1px solid var(--g20);background:#fff;color:var(--blue);text-decoration:none;cursor:pointer}.la button:hover{border-color:var(--blue)}.la a{border-color:transparent;background:var(--grad);color:#fff}.la a:hover{filter:brightness(1.08)}.la span{margin-left:auto;font-size:12.5px;color:var(--g60)}',
    '.ld:not([hidden]){display:grid;grid-template-columns:96px minmax(0,1fr);gap:10px 14px;margin:14px 0 0;padding:16px 18px;background:var(--bg);border-radius:12px;font-size:13.5px;line-height:1.6}.ld dt{font-weight:800;color:var(--g80)}.ld dd{margin:0;white-space:pre-line}',
    '.lnext{display:block;width:100%;font:inherit;font-weight:700;padding:15px;margin-top:14px;border-radius:16px;border:1px solid var(--g20);background:#fff;color:var(--blue);cursor:pointer}.lnext:hover{border-color:var(--blue)}',
    '@media(min-width:761px){#viewList .dstripin{flex-wrap:wrap;cursor:default}}',
    '@media(max-width:760px){#viewList .kpis{gap:6px;margin-top:14px}#viewList .kpi{padding:9px 6px;text-align:center;min-width:0}#viewList .kpi .k{font-size:11px;letter-spacing:-.04em;white-space:nowrap}#viewList .kpi .v{font-size:18px}#viewList .kpi small{display:none}',
    '.li{grid-template-columns:minmax(0,1fr);gap:8px;padding:16px}.lw{display:flex;align-items:baseline;gap:8px}.lw b{font-size:18px;flex-shrink:0}.lw span{margin:0}.li h3{font-size:16px}.ld:not([hidden]){grid-template-columns:minmax(0,1fr);gap:2px;padding:14px}.ld dd{margin-bottom:10px}}'].join('');
  document.head.appendChild(css);
  route();
})();

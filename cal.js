/* Giao diện Lịch */
(function(root){
  var L=root.Lunar,C=root.Core,VQ=root.VQ;
  var $=function(i){return document.getElementById(i)};
  var NS='http://www.w3.org/2000/svg';
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  var pad2=C.pad2;
  var CHEV='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var EDIT_SVG='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
  function fold(t){
    t=String(t).toLowerCase().replace(/đ/g,'d');
    try{t=t.normalize('NFD').replace(/[\u0300-\u036f]/g,'')}catch(e){}
    return t;
  }

  var today=C.todayJD();
  var st={sel:today,vy:0,vm:0,screen:'home',search:false},allDraw=null,searchFn=null;
  function setView(jd){var s=L.date(jd);st.sel=jd;st.vy=s[2];st.vm=s[1]}
  setView(today);

  function lunarLabel(jd,full){
    var l=L.lunarOfJD(jd);
    if(l.d===1||full)return l.d+'/'+l.m+(l.l?'n':'');
    return String(l.d);
  }
  function relLabel(jd){
    var d=jd-today;
    if(d===0)return 'Hôm nay';
    if(d===1)return 'Ngày mai';
    if(d===-1)return 'Hôm qua';
    var s=C.fmtJD(jd);
    return s+' · '+(d>0?d+' ngày nữa':(-d)+' ngày trước');
  }
  function monthName(l){
    return 'Tháng '+L.LM[l.m-1]+(l.l?' nhuận':'')+' ('+(L.monthLength(l._jd)===30?'Đ':'T')+')';
  }

  /* khối đầu trang: tháng/năm, ngày dương lớn, khối âm lịch */
  function headHTML(jd,vm,vy){
    var s=L.date(jd),l=L.lunarOfJD(jd);l._jd=jd;
    return '<div class="ct">Tháng '+vm+', '+vy+'</div>'+
      '<div class="sd"><span class="bn">'+s[0]+'</span><div class="sdl"><div class="wd">'+L.WD[L.weekday(jd)]+'</div><div class="rl">'+esc(relLabel(jd))+'</div></div>'+
      '<div class="lu"><div class="lk">ÂM LỊCH</div><div class="lrow"><span class="ld">'+l.d+'</span><div><div class="lm">'+esc(monthName(l))+'</div><div class="ly">Năm '+L.ccName(L.yearCC(l.y))+'</div></div></div><div class="tiet">Tiết '+L.tiet(jd)+'</div></div></div>';
  }

  /* ---------- màn hình chính của lịch ---------- */
  function render(){
    today=C.todayJD();
    var el=$('calS');if(!el)return;
    var sel=st.sel,s=L.date(sel),l=L.lunarOfJD(sel);
    var evs=VQ.events,isToday=sel===today;
    var h='';
    h+=headHTML(sel,st.vm,st.vy);
    var onDay=C.eventsOn(evs,sel);
    if(isToday&&onDay.length){
      onDay.slice(0,3).forEach(function(e){h+='<button class="blink" data-a="edit" data-id="'+e.id+'">'+esc(e.t)+'</button>'});
      if(onDay.length>3)h+='<div class="more">+'+(onDay.length-3)+' sự kiện khác</div>';
    }
    if(isToday){
      C.remindersOn(evs,today).forEach(function(r){
        h+='<button class="rmd" data-a="edit" data-id="'+r.ev.id+'"><b>'+(r.days===1?'Ngày mai':r.days+' ngày nữa')+'</b>: '+esc(r.ev.t)+'</button>';
      });
    }
    if(!isToday&&onDay.length){
      h+='<div class="sl">Sự kiện ngày này</div>';
      onDay.forEach(function(e){h+='<button class="se" data-a="edit" data-id="'+e.id+'"><b>'+esc(e.t)+'</b>'+(e.n?'<span>'+esc(e.n)+'</span>':'')+'</button>'});
    }
    /* lưới tháng */
    var first=C.jdOf(st.vy,st.vm,1),dim=L.daysInMonth(st.vy,st.vm),off=(L.weekday(first)+6)%7,rows=Math.ceil((off+dim)/7);
    h+='<div class="mn"><button data-a="prev" aria-label="Tháng trước"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>'+
       '<span class="mt">Tháng '+st.vm+'</span><button data-a="next" aria-label="Tháng sau"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div>';
    h+='<div class="gd">';
    ['T2','T3','T4','T5','T6','T7','CN'].forEach(function(d,i){h+='<div class="gh'+(i===6?' cn':'')+'">'+d+'</div>'});
    for(var i=0;i<rows*7;i++){
      var jd=first-off+i,sd=L.date(jd),out=sd[1]!==st.vm,lu=L.lunarOfJD(jd),cn=i%7===6;
      var cls='gc'+(out?' out':'')+(cn?' cn':'')+(jd===today?' td':'')+(jd===sel&&jd!==today?' sl2':'')+(lu.d===1||lu.d===15?' hl':'');
      var dot=C.eventsOn(evs,jd).length?'<i></i>':'';
      h+='<button class="'+cls+'" data-a="day" data-j="'+jd+'"><span class="sn">'+sd[0]+'</span><span class="ln">'+(out&&lu.d!==1?lu.d:lunarLabel(jd))+'</span>'+dot+'</button>';
    }
    h+='</div><div class="sp"></div>';
    el.innerHTML=h;
  }

  /* ---------- lớp phủ ---------- */
  function ovOpen(id,title,body,onClose){
    var o=$(id);
    o.innerHTML=(id==='ovB'?'<div class="oh"><b>'+esc(title)+'</b></div>':'')+'<div class="ob" id="'+id+'B">'+body+'</div>';
    o.classList.add('on');
    o._close=onClose||null;
    updateNav();
    return $(id+'B');
  }
  function ovClose(id){var o=$(id);o.classList.remove('on');o.innerHTML='';if(o._close){var f=o._close;o._close=null;f()}updateNav()}
  function anyOv(){return $('ovA').classList.contains('on')||$('ovB').classList.contains('on')}

  function opts(a,b,sel){var s='';for(var i=a;i<=b;i++)s+='<option value="'+i+'"'+(i===sel?' selected':'')+'>'+i+'</option>';return s}

  /* ---------- thêm / sửa sự kiện ---------- */
  function openForm(ev){
    var isNew=!ev;
    var s=L.date(st.sel);
    var f=ev?{ct:ev.ct,d:ev.d,m:ev.m,y:ev.y,lp:ev.lp,rp:ev.rp,rd:ev.rd,t:ev.t,n:ev.n||''}:{ct:'s',d:s[0],m:s[1],y:s[2],lp:0,rp:'n',rd:1,t:'',n:''};
    var body='<div class="fl">Tên sự kiện</div><input class="fi" id="f_t" maxlength="100" placeholder="Ví dụ: Giỗ, sinh nhật, họp" value="'+esc(f.t)+'">'+
      '<div class="fl">Tính ngày theo</div><div class="sg" id="f_ct"><button data-v="s">Dương lịch</button><button data-v="l">Âm lịch</button></div>'+
      '<div class="fl">Ngày bắt đầu</div><div class="f3"><select class="fi" id="f_d"></select><select class="fi" id="f_m">'+opts(1,12,f.m)+'</select><input class="fi" id="f_y" type="number" inputmode="numeric" min="1900" max="2100" value="'+f.y+'"></div>'+
      '<label class="chk" id="f_lpw"><input type="checkbox" id="f_lp"> Tháng nhuận (chỉ dùng cho sự kiện một lần)</label>'+
      '<div class="fl">Lặp lại</div><div class="sg" id="f_rp"><button data-v="n">Không</button><button data-v="m">Hàng tháng</button><button data-v="y">Hàng năm</button></div>'+
      '<div class="nx2" id="f_nx"></div>'+
      '<div class="fl">Nhắc trước</div><select class="fi" id="f_rd"><option value="0">Không nhắc</option><option value="1">1 ngày</option><option value="2">2 ngày</option><option value="3">3 ngày</option><option value="7">7 ngày</option><option value="14">14 ngày</option></select>'+
      '<div class="fl">Ghi chú <span class="fc" id="f_cnt"></span></div><textarea class="fi" id="f_n" rows="6" maxlength="'+C.MAXNOTE+'" placeholder="Có thể ghi nhiều, khoảng 1000 chữ"></textarea>'+
      '<div class="err" id="f_err"></div>'+
      '<div class="fb">'+(isNew?'':'<button class="dg" id="f_del">Xoá</button>')+'<span style="flex:1"></span><button id="f_no">Huỷ</button><button class="sv" id="f_ok">Lưu</button></div>';
    var b=ovOpen('ovB',isNew?'Sự kiện mới':'Sửa sự kiện',body);
    var q=function(i){return $(i)};
    q('f_n').value=f.n;q('f_rd').value=String(f.rd);q('f_lp').checked=!!f.lp;
    function fillDays(){q('f_d').innerHTML=opts(1,f.ct==='l'?30:31,Math.min(f.d,f.ct==='l'?30:31))}
    function segPaint(id,v){var bs=q(id).children;for(var i=0;i<bs.length;i++)bs[i].classList.toggle('on',bs[i].getAttribute('data-v')===v)}
    function read(){
      f.t=q('f_t').value.trim();f.d=+q('f_d').value;f.m=+q('f_m').value;f.y=+q('f_y').value;f.lp=q('f_lp').checked?1:0;
      f.rd=+q('f_rd').value;f.n=q('f_n').value;
    }
    function words(t){t=t.trim();return t?t.split(/\s+/).length:0}
    function preview(){
      read();
      q('f_lpw').style.display=(f.ct==='l'&&f.rp==='n')?'flex':'none';
      var out='';
      if(f.y>=1900&&f.y<=2100){
        var tmp={id:'_',t:'x',ct:f.ct,d:f.d,m:f.m,y:f.y,lp:f.rp==='n'?f.lp:0,rp:f.rp,rd:f.rd,c:1,u:1};
        var sj=C.startJD(tmp);
        if(sj===null)out='Ngày âm lịch này không tồn tại.';
        else{
          var nx=C.nextOcc(tmp,today);
          out=nx===null?'Ngày bắt đầu: '+L.WD[L.weekday(sj)]+', '+C.fmtJD(sj)+' (đã qua)':'Lần tới: '+L.WD[L.weekday(nx)]+', '+C.fmtJD(nx)+(nx===today?' (hôm nay)':' (còn '+(nx-today)+' ngày)');
        }
      }
      q('f_nx').textContent=out;
      q('f_cnt').textContent=words(q('f_n').value)+' chữ';
    }
    function paint(){segPaint('f_ct',f.ct);segPaint('f_rp',f.rp);preview()}
    fillDays();q('f_d').value=String(Math.min(f.d,f.ct==='l'?30:31));paint();
    q('f_ct').addEventListener('click',function(ev2){
      var v=ev2.target.getAttribute&&ev2.target.getAttribute('data-v');if(!v||v===f.ct)return;
      read();
      var jd=null;
      if(f.ct==='s'){jd=C.jdOf(f.y,f.m,Math.min(f.d,L.daysInMonth(f.y,f.m)));var l=L.lunarOfJD(jd);f.d=l.d;f.m=l.m;f.y=l.y;f.lp=l.l}
      else{var sd=L.lunar2solar(f.d,f.m,f.y,f.lp);if(sd[0]){f.d=sd[0];f.m=sd[1];f.y=sd[2]}f.lp=0}
      f.ct=v;fillDays();q('f_d').value=String(f.d);q('f_m').value=String(f.m);q('f_y').value=String(f.y);q('f_lp').checked=!!f.lp;paint();
    });
    q('f_rp').addEventListener('click',function(ev2){var v=ev2.target.getAttribute&&ev2.target.getAttribute('data-v');if(!v)return;f.rp=v;paint()});
    ['f_d','f_m','f_y','f_lp','f_rd'].forEach(function(i){q(i).addEventListener('change',preview)});
    q('f_y').addEventListener('input',preview);
    q('f_n').addEventListener('input',preview);
    q('f_no').addEventListener('click',function(){ovClose('ovB')});
    if(!isNew)q('f_del').addEventListener('click',function(){
      if(window.confirm('Xoá sự kiện "'+ev.t+'"? Việc xoá cũng được đồng bộ lên Drive.')){VQ.remove(ev.id);ovClose('ovB');refreshAll()}
    });
    q('f_ok').addEventListener('click',function(){
      read();
      var err=q('f_err');err.textContent='';
      if(!f.t){err.textContent='Nhập tên sự kiện';return}
      if(!(f.y>=1900&&f.y<=2100)){err.textContent='Năm phải từ 1900 đến 2100';return}
      if(f.ct==='s'&&f.d>L.daysInMonth(f.y,f.m)){err.textContent='Tháng '+f.m+'/'+f.y+' chỉ có '+L.daysInMonth(f.y,f.m)+' ngày';return}
      var n={id:isNew?C.uid('e'):ev.id,t:f.t.slice(0,100),n:f.n.slice(0,C.MAXNOTE),ct:f.ct,d:f.d,m:f.m,y:f.y,lp:f.ct==='l'&&f.rp==='n'?f.lp:0,rp:f.rp,rd:f.rd,c:isNew?Date.now():(ev.c||Date.now())};
      if(C.startJD(n)===null){err.textContent='Ngày âm lịch này không tồn tại';return}
      VQ.upsert(n);ovClose('ovB');refreshAll();
    });
    if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  }

  /* ---------- tất cả sự kiện ---------- */
  var FILTERS=[['all','Tất cả'],['l','Âm lịch'],['s','Dương lịch'],['m','Hàng tháng'],['y','Hàng năm'],['n','Một lần'],['h','Ngày lễ'],['o','Của tôi']];
  function openAll(){
    function build(){
    var td=C.todayJD(),rows=[],ids=VQ.events;
    for(var id in ids){var e=ids[id];if(e.x)continue;rows.push({ev:e,nx:C.nextOcc(e,td)})}
    rows.sort(function(a,b){
      if(a.nx===null&&b.nx===null)return (C.startJD(b.ev)||0)-(C.startJD(a.ev)||0);
      if(a.nx===null)return 1;if(b.nx===null)return -1;
      return a.nx-b.nx||(a.ev.c||0)-(b.ev.c||0);
    });
      return rows;
    }
    var flt='all',q='';
    st.search=false;
    var body='<div id="a_h"></div><div id="a_s" style="display:none"><input class="fi" id="a_q" placeholder="Tìm sự kiện hoặc ghi chú" autocomplete="off"></div><div class="chs" id="a_f"></div><div class="al" id="a_l"></div>';
    ovOpen('ovA','Tất cả sự kiện',body);
    function draw(){
      var td=C.todayJD(),rows=build(),ts=L.date(td);
      $('a_h').innerHTML=headHTML(td,ts[1],ts[2]);
      var fe=$('a_f');fe.innerHTML=FILTERS.map(function(x){return '<button data-f="'+x[0]+'"'+(x[0]===flt?' class="on"':'')+'>'+x[1]+'</button>'}).join('');
      var terms=fold(q).split(/\s+/).filter(Boolean),h='',n=0;
      rows.forEach(function(r){
        var e=r.ev;
        if(flt==='h'&&e.id.indexOf('hol-')!==0)return;if(flt==='o'&&e.id.indexOf('hol-')===0)return;
        if(flt==='l'&&e.ct!=='l')return;if(flt==='s'&&e.ct!=='s')return;
        if((flt==='m'||flt==='y'||flt==='n')&&e.rp!==flt)return;
        var hay=fold(e.t+' '+(e.n||'')),ok=true;
        for(var i=0;i<terms.length;i++)if(hay.indexOf(terms[i])<0){ok=false;break}
        if(!ok)return;
        n++;
        var rem=r.nx===null?'Đã qua':(r.nx===td?'Hôm nay':'còn '+(r.nx-td)+' ngày');
        var nxs=r.nx===null?'':(e.rp==='n'?' · '+L.WD[L.weekday(r.nx)]:' → '+L.WD[L.weekday(r.nx)]+', '+C.fmtJD(r.nx));
        h+='<div class="er" data-id="'+e.id+'"><div class="r1"><b>'+esc(e.t)+'</b><span class="r1r"><span class="rem'+(r.nx===td?' tdy2':'')+'">'+rem+'</span><button class="edb" data-a="edit" data-id="'+e.id+'" aria-label="Sửa sự kiện">'+EDIT_SVG+'</button></span></div>'+
           '<div class="r2"><span class="bd '+e.ct+'">'+(e.ct==='l'?'Âm':'Dương')+'</span><span>'+esc(C.recurText(e))+esc(nxs)+'</span></div>'+
           (e.n?'<div class="ntw"><div class="nt">'+esc(e.n)+'</div><button class="nxb" data-a="tog" aria-label="Xem đầy đủ ghi chú">'+CHEV+'</button></div>':'')+'</div>';
      });
      var le=$('a_l');
      le.innerHTML=h||'<div class="emp">'+(rows.length?'Không tìm thấy sự kiện':'Chưa có sự kiện nào. Bấm "Thêm sự kiện" ở màn hình lịch.')+'</div>';
      var nts=le.querySelectorAll('.nt');
      for(var i=0;i<nts.length;i++){
        var nt=nts[i];
        if(nt.scrollHeight<=nt.clientHeight+1)nt.parentNode.classList.add('short');
      }
    }
    draw();allDraw=draw;
    $('a_q').addEventListener('input',function(){q=this.value;draw()});
    searchFn=function(on){
      st.search=!!on;$('a_s').style.display=on?'':'none';
      if(on)$('a_q').focus();else{$('a_q').value='';q='';draw()}
      updateNav();
    };
    $('a_f').addEventListener('click',function(ev2){var v=ev2.target.getAttribute&&ev2.target.getAttribute('data-f');if(v){flt=v;draw()}});
    $('a_l').addEventListener('click',function(ev2){
      var tg=ev2.target.closest&&ev2.target.closest('[data-a="tog"]');
      if(tg){ev2.stopPropagation();tg.parentNode.classList.toggle('open');return}
      var ed=ev2.target.closest&&ev2.target.closest('[data-a="edit"]');
      if(ed){ev2.stopPropagation();var e=VQ.events[ed.getAttribute('data-id')];if(e&&!e.x)openForm(e)}
    });
  }

  /* ---------- đổi dương lịch - âm lịch ---------- */
  function openConv(){
    var mode='s2l',s=L.date(st.sel),l=L.lunarOfJD(st.sel);
    function ymd(a){return a[2]+'-'+pad2(a[1])+'-'+pad2(a[0])}
    var body='<div class="sg" id="c_m"><button data-v="s2l">Dương → Âm</button><button data-v="l2s">Âm → Dương</button></div><div id="c_in"></div><div class="res" id="c_out"></div><div class="fb"><button class="sv" id="c_go" style="display:none">Xem trên lịch</button></div>';
    ovOpen('ovA','Đổi DL - AL',body);
    var target=null;
    function paintIn(){
      var bs=$('c_m').children;for(var i=0;i<bs.length;i++)bs[i].classList.toggle('on',bs[i].getAttribute('data-v')===mode);
      if(mode==='s2l'){
        $('c_in').innerHTML='<div class="fl">Ngày dương lịch</div><input class="fi" type="date" id="c_d" value="'+ymd(s)+'">';
        $('c_d').addEventListener('input',calc);
      }else{
        $('c_in').innerHTML='<div class="fl">Ngày âm lịch</div><div class="f3"><select class="fi" id="c_ld">'+opts(1,30,l.d)+'</select><select class="fi" id="c_lm">'+opts(1,12,l.m)+'</select><input class="fi" id="c_ly" type="number" inputmode="numeric" value="'+l.y+'"></div><label class="chk" style="display:flex"><input type="checkbox" id="c_ll"'+(l.l?' checked':'')+'> Tháng nhuận</label>';
        ['c_ld','c_lm','c_ly','c_ll'].forEach(function(i){$(i).addEventListener('change',calc)});$('c_ly').addEventListener('input',calc);
      }
      calc();
    }
    function calc(){
      var out=$('c_out'),go=$('c_go');target=null;
      if(mode==='s2l'){
        var v=$('c_d').value.split('-');
        if(v.length!==3||!v[0]){out.textContent='Chọn ngày dương lịch';go.style.display='none';return}
        var jd=C.jdOf(+v[0],+v[1],+v[2]),ll=L.lunarOfJD(jd);
        out.innerHTML='<div class="big">'+ll.d+'/'+ll.m+(ll.l?' nhuận':'')+'</div><div>Ngày '+ll.d+' tháng '+L.LM[ll.m-1]+(ll.l?' nhuận':'')+', năm '+L.ccName(L.yearCC(ll.y))+'</div><div class="gr2">'+L.WD[L.weekday(jd)]+' · ngày '+L.ccName(L.dayCC(jd))+'</div>';
        target=jd;
      }else{
        var d=+$('c_ld').value,m=+$('c_lm').value,y=+$('c_ly').value,lp=$('c_ll').checked?1:0;
        if(!(y>=1900&&y<=2100)){out.textContent='Năm phải từ 1900 đến 2100';go.style.display='none';return}
        var sd=L.lunar2solar(d,m,y,lp);
        if(!sd[0]){out.textContent='Ngày âm lịch này không tồn tại';go.style.display='none';return}
        var j2=C.jdOf(sd[2],sd[1],sd[0]),back=L.lunarOfJD(j2);
        if(back.d!==d||back.m!==m){out.textContent='Ngày âm lịch này không tồn tại (tháng chỉ có '+(d>29?'29':'ít hơn')+' ngày)';go.style.display='none';return}
        out.innerHTML='<div class="big">'+pad2(sd[0])+'/'+pad2(sd[1])+'/'+sd[2]+'</div><div>'+L.WD[L.weekday(j2)]+'</div><div class="gr2">Ngày '+L.ccName(L.dayCC(j2))+'</div>';
        target=j2;
      }
      go.style.display='';
    }
    $('c_m').addEventListener('click',function(ev2){var v=ev2.target.getAttribute&&ev2.target.getAttribute('data-v');if(v&&v!==mode){mode=v;paintIn()}});
    $('c_go').addEventListener('click',function(){if(target!==null)goHome(target)});
    paintIn();
  }

  /* ---------- chọn ngày để chạy đến ---------- */
  function openJump(){
    var s=L.date(st.sel);
    ovOpen('ovA','Chọn ngày',
      '<div class="fl">Chạy đến ngày</div><input class="fi" type="date" id="j_d" value="'+s[2]+'-'+pad2(s[1])+'-'+pad2(s[0])+'"><div class="fb"><button id="j_t">Hôm nay</button><span style="flex:1"></span><button class="sv" id="j_go">Đi tới</button></div>');
    $('j_go').addEventListener('click',function(){
      var v=$('j_d').value.split('-');if(v.length!==3||!v[0])return;
      goHome(C.jdOf(+v[0],+v[1],+v[2]));
    });
    $('j_t').addEventListener('click',function(){goHome(C.todayJD())});
  }

  function refreshAll(){render();if(allDraw)allDraw()}

  /* ---------- thanh điều hướng ---------- */
  function updateNav(){
    var nv=$('calNav');if(!nv)return;
    var b=nv.children;
    for(var i=0;i<b.length;i++){var n=b[i].getAttribute('data-n');
      if(n==='search')b[i].classList.toggle('sa',st.screen==='all'&&st.search);
      else b[i].classList.toggle('on',n===st.screen)}
    var fab=$('calFab');
    if(fab)fab.style.display=((st.screen==='home'||st.screen==='all')&&!$('ovB').classList.contains('on'))?'':'none';
  }
  function goHome(jd){
    ovClose('ovB');ovClose('ovA');allDraw=null;searchFn=null;st.search=false;
    setView(jd===undefined||jd===null?C.todayJD():jd);
    st.screen='home';render();updateNav();
  }
  function goScreen(n){
    if(n==='home'){goHome();return}
    if(n==='search'){
      var was=st.screen==='all'&&st.search;
      ovClose('ovB');
      if(st.screen!=='all')goScreen('all');
      if(searchFn)searchFn(!was);
      return;
    }
    ovClose('ovB');
    st.screen=n;allDraw=null;searchFn=null;st.search=false;
    if(n==='all')openAll();else if(n==='conv')openConv();else openJump();
    updateNav();
  }

  /* ---------- sự kiện bấm ---------- */
  function onClick(ev){
    var t=ev.target.closest&&ev.target.closest('[data-a]');if(!t)return;
    var a=t.getAttribute('data-a');
    if(a==='day'){setView(+t.getAttribute('data-j'));render()}
    else if(a==='prev'){var m=st.vm-1,y=st.vy;if(m<1){m=12;y--}st.vm=m;st.vy=y;render()}
    else if(a==='next'){var m2=st.vm+1,y2=st.vy;if(m2>12){m2=1;y2++}st.vm=m2;st.vy=y2;render()}
    else if(a==='add')openForm(null);
    else if(a==='edit'){var e=VQ.events[t.getAttribute('data-id')];if(e&&!e.x)openForm(e)}
  }

  function init(){
    $('calS').addEventListener('click',onClick);
    $('calNav').addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-n]');if(b)goScreen(b.getAttribute('data-n'))});
    $('calFab').addEventListener('click',function(){openForm(null)});
    ['ovA','ovB'].forEach(function(id){
      $(id).addEventListener('click',function(ev){var t=ev.target.closest&&ev.target.closest('[data-a="ovx"]');if(t)ovClose(id)});
    });
    document.addEventListener('visibilitychange',function(){
      if(document.visibilityState==='visible'){
        var nt=C.todayJD();
        if(nt!==today&&st.sel===today)setView(nt);
        if($('vCal').classList.contains('on'))render();
      }
    });
    setInterval(function(){if($('vCal').classList.contains('on')&&!anyOv()){var nt=C.todayJD();if(nt!==today&&st.sel===today)setView(nt);render()}},30000);
    render();updateNav();
  }
  root.CAL={init:init,open:function(){goScreen('all')},refresh:function(){if($('calS')){render();if(allDraw)allDraw()}},closeOverlays:function(){ovClose('ovB');ovClose('ovA');allDraw=null;searchFn=null;st.search=false;st.screen='home';updateNav()},isOverlayOpen:anyOv};
})(window);

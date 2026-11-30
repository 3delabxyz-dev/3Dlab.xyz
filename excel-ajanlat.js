/* 3Dlab.xyz – professzionális Excel árajánlat-lap az ajánlatkérő e-mailhez.
   Beillesztés: <script src="excel-ajanlat.js"></script> az index.html végén, a fő <script> UTÁN. */
(function(){
  const loadX=()=>window.ExcelJS?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';s.onload=ok;s.onerror=()=>no(new Error('ExcelJS nem töltődött be'));document.head.appendChild(s)});
  $('quoteForm').addEventListener('focusin',()=>loadX().catch(()=>{}),{once:true});

  async function build(isPrint,L,U,fd){
    await loadX();
    const now=new Date(),z=n=>String(n).padStart(2,'0');
    const ref='3DL-'+now.getFullYear()+z(now.getMonth()+1)+z(now.getDate())+'-'+z(now.getHours())+z(now.getMinutes())+z(now.getSeconds());
    const INK='FF0B0B0C',BLU='FF1C3BFF',LG='FFEDEDEA',WH='FFFFFFFF',AR='Arial';
    const fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}});
    const th={style:'thin',color:{argb:'FFB5B5B0'}},box={top:th,bottom:th,left:th,right:th};
    const wb=new ExcelJS.Workbook();wb.creator='3Dlab.xyz';wb.created=now;
    const ws=wb.addWorksheet('Árajánlat-kérés',{views:[{showGridLines:false}],pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});
    [36,11,24,14,8,14,14,16,16,18].forEach((w,i)=>ws.getColumn(i+1).width=w);
    const nxt=()=>ws.lastRow.number+1,gap=()=>{ws.addRow([]).height=8};
    const band=(v,bg,sz,h,col)=>{const r=ws.addRow([v]),c=r.getCell(1);c.fill=fill(bg);c.font={name:AR,size:sz,bold:true,color:{argb:col||WH}};c.alignment={vertical:'middle',indent:1};r.height=h;ws.mergeCells(r.number,1,r.number,10)};
    const sec=t=>{gap();band(t.toUpperCase(),INK,10,22)};
    const kv=(k,v,h,last)=>{const r=ws.addRow([k,v]),a=r.getCell(1),b=r.getCell(2);a.font={name:AR,size:10,bold:true};a.fill=fill(LG);a.alignment={vertical:'top',indent:1};b.font={name:AR,size:10};b.alignment={vertical:'top',horizontal:'left',wrapText:true,indent:1};a.border=box;b.border=box;if(h)r.height=h;ws.mergeCells(r.number,2,r.number,last||10);return b};
    const hh=t=>Math.max(20,Math.ceil((t||'').length/115)*15+6);

    band({richText:[{text:'3Dlab',font:{name:AR,size:22,bold:true,color:{argb:WH}}},{text:'.xyz',font:{name:AR,size:22,bold:true,color:{argb:'FF7D93FF'}}}]},INK,22,40);
    band('ÁRAJÁNLAT-KÉRÉS   ·   '+ref+'   ·   '+now.toLocaleString('hu-HU'),BLU,11,24);
    sec('Ügyfél');
    kv('Név',fd.get('ugyfel_neve'));
    const em=fd.get('ugyfel_email');kv('E-mail',{text:em,hyperlink:'mailto:'+em}).font={name:AR,size:10,color:{argb:BLU},underline:true};
    kv('Telefon',fd.get('ugyfel_telefon')||'—');
    kv('Szolgáltatás',fd.get('valasztott_szolgaltatas'));

    const pp=+$('mat').value,tr=Math.round((parseInt($('bT').textContent.replace(/\D/g,''),10)||0)/TRAYFEE),A={};
    if(isPrint){
      const dm=id=>$(id).value.replace('.',','),SN={fine:'Extra finom',mid:'Normál',rough:'Gyors / durva'},TN={deco:'Dísz',std:'Normál',strong:'Erős',max:'Extra erős'};
      sec('Nyomtatási beállítások');
      kv('Anyag',$('mat').selectedOptions[0].textContent.split(':')[0]);
      kv('Fúvóka / réteg',dm('noz')+' mm / '+dm('lay')+' mm');
      kv('Fal / kitöltés',dm('wall')+' mm / '+$('inf').value+'%');
      kv('Felület / erősség',($('gSurf').classList.contains('dim')?'egyedi':SN[surf])+' / '+($('gStr').classList.contains('dim')?'egyedi':TN[stre]));
      const nt=$('notes').value.trim()||'—';kv('Megjegyzés',nt,hh(nt));
      sec('Árazási paraméterek (a sárga mezők átírhatók)');
      const par=(k,v,f)=>{const n=nxt(),c=kv(k,v,0,3);c.numFmt=f;c.fill=fill('FFFFF6CC');c.font={name:AR,size:10,bold:true,color:{argb:BLU}};c.alignment={horizontal:'right'};return '$B$'+n};
      A.rate=par('Gépidő díja',RATE,'#,##0 "Ft/óra"');
      A.fil=par('Filament ára',pp,'#,##0 "Ft/100 g"');
      A.fee=par('Előkészítés',TRAYFEE,'#,##0 "Ft/tálca"');
      A.tr=par('Tálcák száma',tr,'0');
      A.dis=par('Kedvezmény',0,'0%');
    }else{
      sec('Tervezési igény');
      const d=$('det').value.trim()||'—';kv('Leírás',d,hh(d));
      kv('Darabszám a tervezés után',$('dq').value);
    }

    sec('Fájlok'+(L.length?' – a fájlnévre kattintva letölthető':''));
    const H=isPrint?['Fájl','Formátum','Befoglaló méret (mm)','Térfogat (cm³)','Db','Súly össz. (g)','Idő össz. (ó:pp)','Filament (Ft)','Gépidő (Ft)','Összesen (Ft)']:['Fájl','Formátum','Méret (MB)'];
    const hr=ws.addRow(H);hr.height=34;
    H.forEach((_,k)=>{const c=hr.getCell(k+1);c.fill=fill(BLU);c.font={name:AR,size:10,bold:true,color:{argb:WH}};c.alignment={vertical:'middle',horizontal:'center',wrapText:true};c.border=box});
    let sF=0,sM=0,ok=0;const r0=nxt();
    L.forEach((it,i)=>{
      const n=nxt(),url=U[it.name],nm=url?{text:it.name,hyperlink:url}:it.name,R=isPrint?it.r:null,g=it.geo;let v;
      if(isPrint){
        if(R){ok++;sF+=R.w/100*pp;sM+=R.h*RATE}
        v=[nm,it.ext.toUpperCase(),g?g.dim.map(x=>x.toFixed(1)).join(' × '):'—',g?+g.vol.toFixed(2):'—',it.qty,R?+R.w.toFixed(1):null,R?R.h/24:null,
          R?{formula:'F'+n+'/100*'+A.fil,result:R.w/100*pp}:null,
          R?{formula:'G'+n+'*24*'+A.rate,result:R.h*RATE}:null,
          R?{formula:'H'+n+'+I'+n,result:R.w/100*pp+R.h*RATE}:ST[it.state]];
      }else v=[nm,it.ext.toUpperCase(),+(it.f.size/1048576).toFixed(2)];
      const r=ws.addRow(v);r.height=20;
      v.forEach((_,k)=>{const c=r.getCell(k+1);c.border=box;c.font=k===0&&url?{name:AR,size:10,color:{argb:BLU},underline:true}:{name:AR,size:10};c.alignment={vertical:'middle',horizontal:k===0?'left':(k<3||k===4)?'center':'right',indent:k===0?1:0,wrapText:k===0};if(i%2)c.fill=fill('FFF6F6F3')});
      if(isPrint){r.getCell(4).numFmt='0.0';r.getCell(6).numFmt='0.0';r.getCell(7).numFmt='[h]:mm';[8,9,10].forEach(k=>r.getCell(k).numFmt='#,##0 "Ft"')}
    });

    gap();
    if(!isPrint)kv('Árazás','Egyedi ajánlat a skicc és a leírás alapján.');
    else if(!ok)kv('Összeg',L.length?'Egyedi ajánlat: a fájl(ok) kézi árazást igényelnek.':'Nincs feltöltött fájl.');
    else{
      const r1=r0+L.length-1;
      const tot=(k,f,res,big)=>{const n=nxt(),r=ws.addRow([k]),a=r.getCell(1),j=r.getCell(10);j.value={formula:f,result:res};j.numFmt='#,##0 "Ft"';j.alignment={horizontal:'right',vertical:'middle',indent:1};a.alignment={horizontal:'right',vertical:'middle',indent:1};[a,j].forEach(c=>{c.font={name:AR,size:big?13:10,bold:!!big,color:{argb:big?WH:INK}};c.fill=fill(big?BLU:LG);c.border=box});r.height=big?30:20;ws.mergeCells(n,1,n,9);return n};
      const nF=tot('Filament összesen','SUM(H'+r0+':H'+r1+')',sF),nM=tot('Gépidő összesen','SUM(I'+r0+':I'+r1+')',sM),nT=tot('Előkészítés',A.tr+'*'+A.fee,tr*TRAYFEE);
      const nS=tot('Részösszeg','J'+nF+'+J'+nM+'+J'+nT,sF+sM+tr*TRAYFEE),nD=tot('Kedvezmény','-J'+nS+'*'+A.dis,0);
      tot('AJÁNLOTT VÉGÖSSZEG','J'+nS+'+J'+nD,sF+sM+tr*TRAYFEE,1);
      if(ok<L.length){gap();kv('Figyelem',(L.length-ok)+' tétel kézi árazást igényel, az összeg ezeket nem tartalmazza.')}
    }
    gap();band('Becsült ajánlat · a végleges összeget átnézés után e-mailben erősítjük meg · 3delab.xyz@gmail.com · +36 30 420 3097',LG,9,22,'FF3A3A37');
    const buf=await wb.xlsx.writeBuffer();
    return{ref,file:new File([buf],'Arajanlat-'+ref+'.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})};
  }

  /* A meglévő post() köré csomagolva: küldés előtt elkészíti és feltölti az Excelt. */
  const _post=window.post;
  window.post=async function(fd){
    if(!fd.has('ajanlat_azonosito')){
      try{
        $('btnSend').textContent='Excel összeállítása...';
        const isPrint=!$('sPrint').hidden,L=isPrint?S.print:S.design,U={};
        String(fd.get('fajl_letoltese')||'').split('\n').forEach(l=>{const m=l.match(/^(.*): (https?:\/\/\S+)$/);if(m)U[m[1]]=m[2]});
        const x=await build(isPrint,L,U,fd);
        fd.set('ajanlat_azonosito',x.ref);
        fd.set('subject',String(fd.get('subject')).replace('Új ajánlatkérés','Új ajánlatkérés '+x.ref));
        if(SEND_ATTACHMENT&&x.file.size<=ATT_MAX)fd.set('attachment',x.file,x.file.name);
        fd.set('arajanlat_excel_letoltes',await uploadFile(x.file));
      }catch(err){console.warn('Excel összeállítása sikertelen, sima e-mail megy:',err)}
    }
    return _post(fd);
  };
})();

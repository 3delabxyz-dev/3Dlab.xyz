/* 3Dlab.xyz: rétegvonalas tárgyak. Minden tárgy egy képlet, ezt szeleteljük rétegekre, ahogy a nyomtató is teszi.
   Használat: <canvas class="rt" data-o="harmonika"></canvas>. A data-o egy jelenet neve (J), a jelenet egy vagy több tárgyból (T) áll,
   és megmondja, mit csinál a tárgy, amikor rámutatnak: a harmonika összenyomódik, a drón felszáll, a fogaskerék hajt. */
(function(){
var M=Math,P=M.PI,S=M.sin,C=M.cos,A=M.abs,mx=M.max,mn=M.min,h=M.hypot,at=M.atan2;
function hs(t){t-=M.floor(t);return A(t*2-1)}
function si(x,a,b){x=mx(0,mn(1,(x-a)/(b-a)));return x*x*(3-2*x)}
function tort(x){return x-M.floor(x)}
function seg(x,y,a,b,c,d){var p=c-a,q=d-b,t=mx(0,mn(1,((x-a)*p+(y-b)*q)/(p*p+q*q)));return h(x-a-t*p,y-b-t*q)}
function box(x,y,a,b,r){var p=A(x)-a+r,q=A(y)-b+r;return h(mx(p,0),mx(q,0))+mn(mx(p,q),0)-r}
function gor(u,K){for(var i=1;i<K.length-1&&u>K[i][0];i++);var a=K[i-1],b=K[i],t=mx(0,mn(1,(u-a[0])/(b[0]-a[0])));t=t*t*(3-2*t);return a[1]+(b[1]-a[1])*t}
var TO=P/4; /* itt tört le a fog */
function jag(a){return .69+.03*S(a*90)}
function fog(x,y,n,R){return h(x,y)-R-.11*mx(-1,mn(1,C(n*at(y,x))*2.1-.3))}
function korok(x,y,n,R,r,e){var d=9;for(var i=0;i<n;i++){var a=(i+(e||0))/n*2*P;d=mn(d,h(x-R*C(a),y-R*S(a)))}return d-r}
function kerek(x,y){return mx(fog(x,y,16,.79),.2-h(x,y),-korok(x,y,6,.47,.115))}
var betu;function szo(x,y){ /* a kulcstartó felirata: képpontokból kiolvasva */
 if(!betu){var c=document.createElement('canvas');c.width=256;c.height=128;var g=c.getContext('2d',{willReadFrequently:true});g.font='700 118px ISOCPEUR,"Iso web",Arial';g.textAlign='center';g.textBaseline='alphabetic';g.fillText('3D',128,104);betu=g.getImageData(0,0,256,128).data}
 var i=M.round(x*140+128),j=M.round(y*140+64);return i<0||j<0||i>255||j>127?.5:.5-betu[(j*256+i)*4+3]/255}
function egy(){return 1}
var T={ /* H: magasság, n: rétegszám, k: ha két réteg kulcsa azonos, nem számoljuk újra, f: negatív = anyag, G: finomabb rács, R: sugár */
vaza:{H:2.55,n:78,f:function(x,y,z){var u=z/2.55,r=gor(u,[[0,.5],[.4,.84],[.86,.36],[1,.5]])*(1+.075*C(7*at(y,x)+u*5.4)),R=h(x,y);return mx(R-r,u<.03?-1:r-.075-R)}},
kerek:{H:.5,n:15,k:egy,f:kerek},
kis:{H:.5,n:15,k:egy,R:.5,f:function(x,y){return mx(fog(x,y,8,.395),.13-h(x,y))}},
csonka:{H:.5,n:15,k:egy,G:120,f:function(x,y){var a=at(y,x),d=kerek(x,y);return A(a-TO)<P/14?mx(d,h(x,y)-jag(a)):d}},
potfog:{H:.5,n:15,k:egy,G:150,R:.95,f:function(x,y){var a=at(y,x);return A(a-TO)<P/15?mx(kerek(x,y),jag(a)+.012-h(x,y)):.05}},
racs:{H:.5,n:15,k:function(z){return z<.06},f:function(x,y,z){var o=fog(x,y,16,.79),R=h(x,y),r=mn(.13-A(((x+9.13)%.26)-.13),.13-A(((y+9.13)%.26)-.13));return mx(o,.2-R,z<.06?-1:mn(.66-R,R-.32,r-.026))}},
harmonika:{H:2.1,n:64,f:function(x,y,z){var u=z/2.1,R=h(x,y),v=u<.075||u>.925,r=v?.74:.5+.22*(1-hs((u-.075)/.85*6));return mx(R-r,(v?.42:r-.12)-R)}},
dron:{H:.36,n:12,k:function(z){return z<.15?1:2},f:function(x,y,z){var X=A(x),Y=A(y),d=h(X-.64,Y-.64),t=mn(A(d-.31)-.035,d-.09,box(x,y,.25,.25,.07));if(z<.15)t=mn(t,seg(X,Y,0,0,.64,.64)-.06);return mx(t,.09-h(x,y))}},
lapat:{H:.05,n:2,k:egy,G:120,R:.26,f:function(x,y){return mn(box(x,y,.26,.034,.03),box(x,y,.034,.26,.03),h(x,y)-.06)}},
konyok:{H:1.84,n:60,f:function(x,y,z){var q=x-.1,w=z-.72,e=mn(z<.72?A(x+.45):9,q<0&&w>0?A(h(q,w)-.55):9,q>=0?A(w-.55):9),d=h(e,y),t=mx(d-.34,x-.95);if(z<.14)t=mn(t,mx(h(x+.45,y)-.55,-korok(x+.45,y,4,.44,.055,.5)));if(x>.8&&x<.95)t=mn(t,h(w-.55,y)-.53);return mx(t,.24-d)}},
doboz:{H:.86,n:26,f:function(x,y,z){var o=box(x,y,.97,.68,.16),t=z<.08?o:mx(o,-box(x,y,.89,.6,.1)),c=h(A(x)-.76,A(y)-.47);if(z<.72)t=mn(t,mx(c-.11,z>.2?.045-c:-1));if(z>.3&&z<.62&&y>.5&&A(x)<.5)t=mx(t,.055-A(((x+9.1)%.2)-.1));return t}},
fedel:{H:.1,n:3,k:egy,G:110,f:function(x,y){return mx(box(x,y,.97,.68,.16),-mx(A(x)-.5,A(y)-.28,A(((x+9.1)%.2)-.1)-.034),.05-h(A(x)-.76,A(y)-.47))}},
panel:{H:.16,n:6,k:function(z){return z<.05?1:2},G:120,R:.66,f:function(x,y,z){return z<.05?box(x,y,.6,.42,.04):mn(box(x+.2,y-.02,.18,.16,.02),box(x-.3,y+.18,.14,.08,.02),h(x-.3,y-.18)-.1)}},
repulo:{H:.7,n:35,G:120,f:function(x,y,z){var q=(z-.24)/.2,b=q*q<1?M.sqrt(1-q*q):0,p=x>.9||x<-.92?0:x>.5?M.sqrt(1-(x-.5)*(x-.5)/.16):.3+.7*(x+.92)/1.42,Y=A(y),t=mx(Y-.16*b*p,x-.9,-.92-x);if(b*p<.02)t=mx(t,.02);
 if(z>.2&&z<.3)t=mn(t,mx(Y-.98,A(x-.18+.12*Y)-(.26-.1*Y)));if(z>.3&&z<.37)t=mn(t,mx(Y-.4,A(x+.76+.12*Y)-(.14-.06*Y)));if(z>.3)t=mn(t,mx(Y-.03,A(x+.78+(z-.3)*.3)-(.15-(z-.3)*.16)));if(z>.36&&z<.5){var v=(z-.36)/.14;t=mn(t,(h((x-.26)/.24,y/.1)-M.sqrt(1-v*v))*.1)}return t}},
kulcstarto:{H:.22,n:9,k:function(z){return z<.12?1:2},G:130,f:function(x,y,z){var o=box(x,y,.62,.84,.22),r=h(x,y+.6),l=.12-r;return z<.12?mx(o,l):mx(o,l,mn(-o-.055,szo(x,y-.16),r-.19))}},
erme:{H:2.24,n:64,f:function(x,y,z){var i=M.floor(z/.28),m=z-i*.28;return h(x-.045*S(i*2.4),y-.045*C(i*3.1))-(m<.045?.6:.66)}},
tekercs:{H:.86,n:28,f:function(x,y,z){var R=h(x,y),p=z<.09||z>.77;return mx(p?mx(R-.95,-korok(x,y,5,.56,.15)):R-(.74+.02*hs(z*11)),.2-R)}},
vhaz:{H:.46,n:15,k:function(z){return z<.07?1:2},f:function(x,y,z){var r=h(x,y),d=mx(box(x,y,.95,.95,.17),.81-r,.075-h(A(x)-.78,A(y)-.78));return z<.07?mn(d,mx(mn(A(x),A(y))-.045,r-.85),r-.27):d}},
vkerek:{H:.3,n:10,G:110,R:.74,f:function(x,y,z){var r=h(x,y),a=at(y,x)+z*2+r*.7;return mn(r-.26,mx(A(tort(a*3.5/P)-.5)*2*P/7*r-.075,r-.74))}},
gumilab:{H:.95,n:32,f:function(x,y,z){var R=h(x,y);return mx(R-(.9-.3*z/.95-(z>.4&&z<.56?.1:0)),.17-R)}},
bak:{H:.95,n:32,f:function(x,y,z){return mx(box(x,y,.95,.62,.1),z<.74?(1-h(x/.62,z/.74))*.5:-1)}},
suly:{H:.42,n:13,k:egy,f:function(x,y){return mx(box(x,y,.97,.72,.1),.13-h(x,y))}},
konzol:{H:1.42,n:46,f:function(x,y,z){var t=9;if(z<.17)t=mx(box(x,y,.88,.62,.1),.1-h(A(x)-.45,y-.2));var l=mx(A(y+.52)-.09,A(x)-(z>.95?M.sqrt(mx(0,.2209-(z-.95)*(z-.95)))+.41:.88));l=mx(l,.2-h(x,z-.92));t=mn(t,l);return mn(t,mx(A(A(x)-.72)-.06,y-.55+z*.95,-y-.55))}}
};
/* egy réteg körvonala: rács, majd az előjelváltások összefűzése zárt vonalakká */
function szelet(f,z,G){
 var N=G+1,L=2.1/G,v=new Float32Array(N*N),i,j,k,K={},E={},ki=[];
 for(j=0;j<N;j++)for(i=0;i<N;i++)v[j*N+i]=f(-1.05+i*L,-1.05+j*L,z)||1e-6;
 function pt(id,p,q){if(!E[id]){var t=v[p]/(v[p]-v[q]);E[id]=[-1.05+(p%N+(q%N-p%N)*t)*L,-1.05+((p/N|0)+((q/N|0)-(p/N|0))*t)*L]}return id}
 for(j=0;j<G;j++)for(i=0;i<G;i++){var a=j*N+i,c=[a,a+1,a+N+1,a+N],e=[2*a,2*(a+1)+1,2*(a+N),2*a+1],be=[],kf=[],s=0;
  for(k=0;k<4;k++)if(v[c[k]]<0)s++;if(!s||s==4)continue;
  for(k=0;k<4;k++){var p=c[k],q=c[(k+1)%4],x=v[p]<0,y=v[q]<0;if(x!=y){pt(e[k],mn(p,q),mx(p,q));(x?kf:be).push([k,e[k]])}}
  kf.forEach(function(u){var b=be.map(function(w){return[(w[0]-u[0]+4)%4,w[1]]}).sort(function(m,n){return m[0]-n[0]})[0];K[u[1]]=b[1]})}
 for(var st in K){if(K[st]===undefined)continue;var u=[],id=st,o=0;while(K[id]!==undefined&&o++<9e3){u.push(E[id][0],E[id][1]);var nx=K[id];K[id]=undefined;id=nx}if(u.length>8)ki.push(new Float32Array(u))}
 return ki}
/* ===== jelenetek =====
   w, h, dp: befoglaló méret, ox, oy: a kép közepe, fi, d: nézet fokban, c: ha van, ennyi mp a végigjátszott mozgás (s.q = 0..1).
   s.t: a mozgás ideje, s.e: ereje 0..1 (rámutatáskor nő, elhagyáskor elhal), s.k: a kék réteg helye, s.v: meddig van kinyomtatva */
var FEK='#0b0b0c',FEV='#8d8d89',KP=1.205,KA=25*P/180;
function forgat(p,x,y,a){var c=C(a),s=S(a);p.f=a;p.x=x-x*c+y*s;p.y=y-x*s-y*c;return p}
function vonal(g,l,sz,w){g.strokeStyle=sz;g.lineWidth=w;g.lineCap='butt';g.beginPath();l.forEach(function(p,i){i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke()}
function csikok(g,V,o,s,n,fv){for(var i=0;i<n;i++){var u=tort(s.t*(.8+.13*(i%3))+i*.377),r=fv(i,u);g.globalAlpha=s.e*mn(1,u*5,(1-u)*3);vonal(g,[V(r[0],r[2],r[3]),V(r[1],r[2],r[3])],r[4]||o.kek,o.w*2)}g.globalAlpha=1}
function fej(g,x,y,a,o){ /* nyomtatófej: a hegye a készülő rétegen, felette a kék szál */
 vonal(g,[[x,y-a*2],[x,y-a*60]],o.kek,mx(1.5,a*.28));g.fillStyle=FEK;g.beginPath();[[-.12,0],[.12,0],[.62,-.75],[.62,-1.05],[1.05,-1.05],[1.05,-2.3],[-1.05,-2.3],[-1.05,-1.05],[-.62,-1.05],[-.62,-.75]].forEach(function(p){g.lineTo(x+p[0]*a,y+p[1]*a)});g.fill()}
function nyomtat(nev,H){return{w:1.95,h:H,c:5,a:function(s){var q=s.q,v=s.v,b=q<.36?v+(1-v)*q/.36:q<.55?1:v*mx(.03,(q-.6)/.4),fel=si(q,.36,.42)*(1-si(q,.54,.6));
 return{p:[{o:nev,v:b,k:b}],utan:function(g,V,m,o,cs){var p=cs(tort(s.q*9+.12));fej(g,p[0],p[1]-fel*m*.9,m*.115,o)}}}}}
var J={
vaza:{w:1.95,h:2.55,forog:1,a:function(s){return{p:[{o:'vaza',f:s.t*1.1,k:s.k}]}}},
racs:{w:1.95,h:.5,d:36,a:function(s){return{p:[{o:'racs',f:s.t*.9,k:s.k}]}}},
harmonika:{w:1.95,h:2.1,a:function(s){var w=s.e*(.5-.5*C(s.t*3.1)),q=1-.5*w;return{p:[{o:'harmonika',k:s.k,lw:1-.25*w,zf:function(u,H){var z=u*H,a=.075*H,b=.925*H;return z<a?z:z>b?a+(b-a)*q+z-b:a+(z-a)*q},rf:function(u){return u<.075||u>.925?1:1+.13*w}}]}}},
dron:{w:2.05,h:.6,d:32,a:function(s){var z=s.e*(.34+.05*S(s.t*2.7)),x=.1*S(s.t*1.9)*s.e,y=.08*C(s.t*1.4)*s.e,p=[{o:'dron',z:z,tx:x,ty:y,k:s.k}];[[1,1],[-1,1],[-1,-1],[1,-1]].forEach(function(q,i){p.push({o:'lapat',x:.64*q[0],y:.64*q[1],z:z+.3,tx:x,ty:y,f:.5+i+(i%2?-1:1)*s.t*15,te:FEK,vo:FEK})});return{p:p,arny:1-.45*s.e}}},
kerekpar:{w:2.22,h:.5,dp:2.1,d:33,ox:.4*C(KA),oy:.4*S(KA),a:function(s){var f=s.t*.62;return{p:[{o:'kerek',f:f,k:s.k},{o:'kis',x:KP*C(KA),y:KP*S(KA),f:3*KA+7*P/8-2*f,te:FEK,vo:FEV}]}}},
konyok:{w:2.2,h:1.84,ox:.12,fi:35,a:function(s){var e=s.e;return{p:[{o:'konyok',k:e>.05?undefined:s.k,kk:e>.05?function(u,i,n){var q=tort((i/n)*3.2-s.t*1.5-s.k*3.2);return q<3.2/n}:null}],utan:function(g,V,m,o){csikok(g,V,o,s,9,function(i,u){var a=i*2.4,r=.06+.13*tort(i*.618),x=.95+u*.95;return[x,x+.2,r*C(a),1.27+r*S(a)]})}}}},
/* a törött kerék gyári darab: sima. A helyére rétegenként épül fel a nyomtatott, és az már hajt */
torott:{w:2.3,h:.5,dp:2.1,d:38,ox:.16,oy:.17,c:5.8,a:function(s){var q=s.q,b=si(q,.03,.4)*(1-si(q,.9,.99)),l=[],r=.42,p=forgat({o:'potfog',sima:1,lo:b},C(TO)*.8,S(TO)*.8,.5);p.x+=C(TO)*r;p.y+=S(TO)*r;
 if(b>.01)l.push({o:'kerek',v:b,k:b<.99?b:s.k,f:P*si(q,.42,.88)});if(b<.99)l.push({o:'csonka',sima:1,lo:b},p);return{p:l}}},
nyomtat:nyomtat('kerek',.75),
nyomtatvaza:nyomtat('vaza',2.7),
doboz:{w:2,h:1.2,d:34,c:3.8,a:function(s){var q=s.q,b=si(q,.02,.34)*(1-si(q,.68,.98)),p=[{o:'doboz'},{o:'panel',z:.2,te:'#1c3bff',vo:'#0c1f9c'}];if(q>0)p.push({o:'fedel',z:.87+.66*(1-b),a:mn(1,b*5)});return{p:p}}},
repulo:{w:2.05,h:.62,fi:38,d:32,a:function(s){var e=s.e,z=e*(.3+.08*S(s.t*2.2)),x=.06*S(s.t*2.2+1)*e,y=.2*S(s.t*1.5)*e;function lev(g,V,o,j){csikok(g,V,o,s,5,function(i,u){var x=1.3-u*2.6;return[x,x-.42,j*(.42+.17*i),.1+.2*(i%3),'#9b9b96']})}
 return{arny:1-.45*e,p:[{o:'repulo',z:z,tx:x,ty:y,k:.41}],elott:function(g,V,m,o){lev(g,V,o,-1)},utan:function(g,V,m,o){lev(g,V,o,1);var a=.6+s.t*19,c=.24+z+x*.93;function v(r,b){return V(.93,r*C(b),c+r*S(b))}
 g.globalAlpha=.25*e;g.fillStyle=o.kek;g.beginPath();for(var i=0;i<30;i++){var q=v(.3,i/30*2*P);g.lineTo(q[0],q[1])}g.fill();g.globalAlpha=1;vonal(g,[v(.3,a),v(-.3,a)],o.kek,mx(2.5,m*.045));var n=v(0,0);g.fillStyle=FEK;g.beginPath();g.arc(n[0],n[1],m*.045,0,7);g.fill()}}}},
kulcstarto:{w:1.75,h:.22,dp:2.35,oy:-.13,fi:0,d:66,a:function(s){var f=.12+.42*s.e*S(s.t*3.6)-.12*s.e;function kar(g,V,m,o,a,b){var l=[];for(var i=0;i<=24;i++){var q=a+(b-a)*i/24;l.push(V(.2*S(q),-.8+.2*C(q),.24))}vonal(g,l,o.kek,mx(2.5,m*.05))}
 return{arny:.55,p:[forgat({o:'kulcstarto'},0,-.6,f)],elott:function(g,V,m,o){kar(g,V,m,o,0,P);var q=V(0,-1,.24);g.fillStyle=FEK;g.beginPath();g.arc(q[0],q[1],m*.05,0,7);g.fill()},utan:function(g,V,m,o){kar(g,V,m,o,P,2*P)}}}},
/* a ház áll, a lapátkerék pörög, és felfelé fújja a levegőt */
ventilator:{w:2.5,h:.5,dp:2.85,fi:28,d:40,a:function(s){return{p:[{o:'vhaz',k:s.k},{o:'vkerek',z:.1,f:-s.t*7,te:FEK,vo:FEV}],utan:function(g,V,m,o){for(var i=0;i<11;i++){var u=tort(s.t*(.75+.12*(i%3))+i*.377),a=i*2.4,r=.18+.5*tort(i*.618),x=r*C(a),y=r*S(a),z=.5+u*1.15;g.globalAlpha=s.e*mn(1,u*5,(1-u)*3);vonal(g,[V(x,y,z),V(x,y,z+.24)],o.kek,o.w*2)}g.globalAlpha=1}}}},
gumilab:{w:2,h:1.37,a:function(s){var w=s.e*(.5-.5*C(s.t*4.4)),q=1-.36*w;return{p:[{o:'gumilab',k:s.k,lw:1-.2*w,zf:function(u,H){return u*H*q},rf:function(u){return 1+.2*w*S(P*u)}},{o:'suly',z:.95*q,te:FEK,vo:FEV}]}}},
/* ugyanaz a súly, mint a gumilábnál, de ez alatt nem mozdul semmi */
bak:{w:2,h:1.37,c:3.6,a:function(s){var q=s.q,le=si(q,.02,.2)*(1-si(q,.8,.98)),r=q>.2&&q<.8?.05*A(S((q-.2)*42))*M.exp(-(q-.2)*22):0;return{p:[{o:'bak',k:s.k},{o:'suly',z:.95+(q?.75*(1-le):.0)+r,te:FEK,vo:FEV,a:q?mn(1,le*4):1}]}}},
/* filamentpolc: 2 x 7 hely, 13 tekercs. A kiválasztott kék, és kijjebb áll, amelyikre rámutatsz, az előrejön a nevével */
polc:{w:5.49,h:1.75,dp:.9,fi:17,d:13,a:function(s){return{arny:0,p:[],elott:function(g,V,m,o){polc(g,V,m,o,s)}}}},
konzol:{w:2.35,h:1.42,dp:1.95,fi:24,c:4.6,a:function(s){var q=s.q,b=mx(.012,1-si(q,.02,.24)+si(q,.44,.84));return{arny:.5*b,p:[{o:'konzol',k:b>.98?s.k:undefined,lw:.6+.4*b,vo:b<.1?'#1c3bff':undefined,zf:function(u,H){return u*H*b}}],elott:function(g,V,m,o){var i,x=1.13,y=.93;g.fillStyle='#fff';g.beginPath();[[-x,-y],[x,-y],[x,y],[-x,y]].forEach(function(p){var q=V(p[0],p[1],0);g.lineTo(q[0],q[1])});g.fill();for(i=1;i<12;i++)vonal(g,[V(-x+i*x/6,-y,0),V(-x+i*x/6,y,0)],'#c9d0ff',.7);for(i=1;i<10;i++)vonal(g,[V(-x,-y+i*y/5,0),V(x,-y+i*y/5,0)],'#c9d0ff',.7);vonal(g,[V(-x,-y,0),V(x,-y,0),V(x,y,0),V(-x,y,0),V(-x,-y,0)],FEK,o.w);
 vonal(g,[V(-.88,.78,0),V(.88,.78,0)],o.kek,1.4);vonal(g,[V(-.88,.7,0),V(-.88,.86,0)],o.kek,1.4);vonal(g,[V(.88,.7,0),V(.88,.86,0)],o.kek,1.4)}}}},
/* a behúzós mező képe: ott áll (data-all), a fogadó ablakban rámutatásra hullámzik */
fajlok:{w:3.7,h:1.8,d:18,dp:2.3,fi:24,a:function(s){return{arny:0,p:[],elott:function(g,V,m,o){lapok(g,V,m,o,s)}}}},
bedob:{w:4.1,h:1.9,dp:3.7,d:30,c:6,a:function(s){var q=s.q,le=si(q,.14,.34)*(1-si(q,.93,1)),z=1.35*(1-le)+.06*S(q*40)*(1-le),x=-.5*(1-si(q,0,.13)*1)*(q>0?1:0),sc=si(q,.38,.66),ar=si(q,.66,.71)*(1-si(q,.9,.94)),B=1.5;
 return{arny:0,p:[{o:'kerek',x:x,z:z,k:q>.38&&q<.93?sc*.99:.6}],elott:function(g,V,m,o){var i,k;g.fillStyle='#fff';g.beginPath();[[-B,-B],[B,-B],[B,B],[-B,B]].forEach(function(p){var c=V(p[0],p[1],0);g.lineTo(c[0],c[1])});g.fill();for(i=1;i<12;i++){k=-B+i*B/6;vonal(g,[V(k,-B,0),V(k,B,0)],'#d6d6d1',.8);vonal(g,[V(-B,k,0),V(B,k,0)],'#d6d6d1',.8)}vonal(g,[V(-B,-B,0),V(B,-B,0),V(B,B,0),V(-B,B,0),V(-B,-B,0)],FEK,o.w*1.2);
  var l=[];for(i=0;i<=48;i++)l.push(V(.98*C(i/24*P),.98*S(i/24*P),0));g.setLineDash([m*.07,m*.05]);vonal(g,l,o.kek,mx(1.5,m*.022));if(le<.98)[[.95,0],[-.95,0],[0,-.95],[0,.95]].forEach(function(p){vonal(g,[V(p[0]+x,p[1],z),V(p[0],p[1],0)],o.kek,mx(1,m*.014))});g.setLineDash([])},
 utan:function(g,V,m,o){if(q<.36||q>.94){var c=V(.62+x,-.62,z+.5),a=m*.36*(q>.33&&q<.36?.88:1);g.beginPath();[[0,0],[0,1],[.23,.79],[.38,1.13],[.55,1.05],[.4,.72],[.71,.7]].forEach(function(p){g.lineTo(c[0]+p[0]*a,c[1]+p[1]*a)});g.closePath();g.lineJoin='miter';g.strokeStyle='#fff';g.lineWidth=mx(3,m*.045);g.stroke();g.fillStyle=FEK;g.fill()}
  if(ar>0){var t=V(0,0,.5),f=m*.25,by=t[1]-m*(.55+.25*ar);g.font='700 '+f+'px ISOCPEUR,"Iso web",Arial';var sz=g.measureText('Kész az ár').width+f*.9;g.globalAlpha=ar;vonal(g,[[t[0],t[1]],[t[0],by]],o.kek,mx(2,m*.03));g.fillStyle=o.kek;g.fillRect(t[0]-sz*.3,by-f*1.5,sz,f*1.5);g.fillStyle='#fff';g.textBaseline='middle';g.textAlign='left';g.fillText('Kész az ár',t[0]-sz*.3+f*.45,by-f*.72);g.globalAlpha=1}}}}},
tekercs:{w:2.2,h:.86,ox:.12,d:32,a:function(s){return{p:[{o:'tekercs',f:-s.t*2.2}],utan:function(g,V,m,o){var l=[],e=.35+.9*s.e;for(var i=0;i<=16;i++){var x=i/16*e;l.push(V(x,.75+.02*x,.43-.1*x*x+.02*S(x*7-s.t*9)*s.e))}vonal(g,l,o.kek,mx(2.5,m*.045))}}}},
erme:{w:1.95,h:2.24,c:4.2,a:function(s){var q=s.q;function el(u){var j=M.floor(u*8);return q<.2?si(q,.012*(7-j),.08+.012*(7-j)):1-si(q,.2+j*.085,.32+j*.085)}return{p:[{o:'erme',k:s.k,zf:function(u,H){return u*H+1.3*el(u)},af:function(u){return 1-el(u)}}]}}}
};
var tar={};
function targy(nev,G,ritk){var id=nev+G+ritk;if(tar[id])return tar[id];var t=T[nev],n=t.n<8?t.n:M.max(6,M.round(t.n*ritk)),r=[],ke={},g=mx(G,t.G||0);
 for(var i=0;i<n;i++){var z=(i+.5)*t.H/n,k=t.k?t.k(z):'z'+i;r.push(ke[k]||(ke[k]=szelet(t.f,z,g)))}return tar[id]={r:r,H:t.H,n:n,R:t.R||.95}}
function szin(g,x0,x1,s){var c=s.split('|');if(c.length==1)return s;var l=g.createLinearGradient(x0,0,x1,0);c.forEach(function(q,i){l.addColorStop(i/(c.length-1),q.trim())});return l}
function lapk(g,V,l,sz,vo,w){g.beginPath();l.forEach(function(p){var q=V(p[0],p[1],p[2]);g.lineTo(q[0],q[1])});g.closePath();if(sz){g.fillStyle=sz;g.fill()}if(vo){g.strokeStyle=vo;g.lineWidth=w;g.stroke()}}
/* rajzolás egy térbeli síkra: O a kezdőpont, A és B a sík két egységnyi iránya, a rajz egysége a század */
function sikra(g,V,O,A,B,fn){var o=V(O[0],O[1],O[2]),a=V(O[0]+A[0],O[1]+A[1],O[2]+A[2]),b=V(O[0]+B[0],O[1]+B[1],O[2]+B[2]);g.save();g.transform((a[0]-o[0])/100,(a[1]-o[1])/100,(o[0]-b[0])/100,(o[1]-b[1])/100,o[0],o[1]);fn(g);g.restore()}
var BET='ISOCPEUR,"Iso web",Arial';
function lapok(g,W,m,o,s){var X=.62,H=1.5,c=.32,n=0;[['OBJ',-1.18,-.6,'#c4c4bf',FEK],['3MF',0,0,'#fff',FEK],['STL',1.18,.6,o.kek,'#fff']].forEach(function(l){var x=l[1],y=l[2],w=o.w*1.5,v=.05,e=s.e*.2*mx(0,S(s.t*3-n++*.8));function V(x,y,z){return W(x,y,z+e)}
  lapk(g,V,[[x+X,y,0],[x+X,y-v,0],[x+X,y-v,H-c],[x+X,y,H-c]],FEK);lapk(g,V,[[x+X,y,H-c],[x+X,y-v,H-c],[x+X-c,y-v,H],[x+X-c,y,H]],FEK);lapk(g,V,[[x-X,y,H],[x-X,y-v,H],[x+X-c,y-v,H],[x+X-c,y,H]],FEK);
  lapk(g,V,[[x-X,y,0],[x+X,y,0],[x+X,y,H-c],[x+X-c,y,H],[x-X,y,H]],l[3],FEK,w);lapk(g,V,[[x+X-c,y,H],[x+X-c,y,H-c],[x+X,y,H-c]],l[4]===FEK?'#0b0b0c':'#fff',FEK,w);
  sikra(g,V,[x-X,y,0],[1,0,0],[0,0,1],function(g){g.fillStyle=l[4];g.textAlign='left';g.textBaseline='alphabetic';g.font='700 44px '+BET;g.fillText(l[0],12,-78);g.strokeStyle=l[4];g.lineWidth=2.2;for(var i=0;i<9;i++){g.beginPath();g.moveTo(12,-12-i*6.2);g.lineTo(112,-12-i*6.2);g.stroke()}})})}
/* rajzolt polc és álló tekercsek: hátulról előre, balról jobbra, alulról felfelé. s.em[i]: mennyire áll kijjebb, és mennyire emeli ki az egér, s.hely: hol vannak a képen */
var TEK=['#fff','#c4c4bf','#0b0b0c','#4b4b51','#fff','#dcdcd7','#a8a8a2','#fff','#0b0b0c','#a8a8a2','#ececE8','#fff','#c4c4bf'];
function polc(g,V,m,o,s){
 var X=2.617,D=.3,W=.72*1.02,ZS=[.06,.93],R=.33,n=s.n||0,E=s.em,hv=s.hv===undefined?-1:s.hv,ci=null;s.hely=[];
 function lap(l,sz){g.beginPath();l.forEach(function(p){var q=V(p[0],p[1],p[2]);g.lineTo(q[0],q[1])});g.closePath();g.fillStyle=sz;g.fill();g.strokeStyle=FEK;g.lineWidth=o.w*1.3;g.stroke()}
 function tab(a,b,c,d,e,f){lap([[a,c,f],[b,c,f],[b,d,f],[a,d,f]],'#fff');lap([[b,c,e],[b,d,e],[b,d,f],[b,c,f]],'#c4c4bf');lap([[a,d,e],[b,d,e],[b,d,f],[a,d,f]],'#ecece8')}
 function kor(x,y,z,r,sz,v){g.beginPath();for(var i=0;i<40;i++){var a=i/40*2*P,q=V(x+r*C(a),y,z+r*S(a));g.lineTo(q[0],q[1])}g.closePath();if(sz){g.fillStyle=sz;g.fill()}if(v){g.strokeStyle=v;g.lineWidth=o.w*(v===FEK?1.2:.9);g.stroke()}}
 function tek(x,y,z,sz,k){var r=R*k,s=sz==='#0b0b0c'||sz==='#4b4b51'||sz===o.kek,v=s?(sz===o.kek?'#0c1f9c':FEV):FEK,i;z+=r;
  kor(x,y-.17*k,z,r,'#fff',FEK);for(i=0;i<7;i++)kor(x,y+(-.14+i*.045)*k,z,r*.82,sz,v);kor(x,y+.14*k,z,r,'#c4c4bf',FEK);y+=.17*k;kor(x,y,z,r,'#fff',FEK);
  kor(x,y,z,r*.8,sz,FEK);kor(x,y,z,r*.68,0,v);kor(x,y,z,r*.56,0,v);kor(x,y,z,r*.42,'#fff',FEK);kor(x,y,z,r*.17,FEK)}
 function ero(j){return E?E[j]:[j===n?1:0,0]}
 tab(-X-.07,-X,-D,D,-.12,1.72);
 ZS.forEach(function(z,r){tab(-X,X,-D,D,z-.06,z);var l=[],i;
  for(i=0;i<7;i++)if(TEK[i+(r?0:7)])l.push(i+(r?0:7));
  /* aki kijjebb van, az takarja a szomszédját */
  l.sort(function(a,b){a=ero(a);b=ero(b);return a[0]+a[1]-b[0]-b[1]});
  l.forEach(function(j){var e=ero(j),x=-X+.42+j%7*W,k=1+.2*e[1],y=.3*e[0]+.2*e[1],u=z+.03*e[1],c=V(x,.17,z+R);
   s.hely[j]=[c[0]-W/2*m,c[1]-.43*m,c[0]+W/2*m,c[1]+.43*m];tek(x,y,u,j===n?o.kek:TEK[j],k);
   if(j===(hv<0?n:hv))ci={p:V(x,y+.17*k,u+2*R*k),j:j,a:hv<0?e[0]:e[1]}})});
 tab(X,X+.07,-D,D,-.12,1.72);
 var nv=s.nev&&ci&&s.nev[ci.j];if(!nv||ci.a<.05)return;
 var f=mx(14,mn(18,m*.21)),b=f*1.55,w,x,y;g.font='400 '+f+'px '+BET;w=g.measureText(nv).width+f;x=mx(1,mn(g.canvas.clientWidth-w-1,ci.p[0]-w/2));y=mx(1,ci.p[1]-b-5);
 g.globalAlpha=mn(1,ci.a*1.5);g.fillStyle=ci.j===n?o.kek:FEK;g.fillRect(x,y,w,b);g.fillRect(ci.p[0]-1,y+b,2,5);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.fillText(nv,x+f/2,y+b*.54);g.globalAlpha=1}
/* gyári, nem nyomtatott darab: egybefüggő test rétegek nélkül. Az oldalfalak hátulról előre, a fogak szerint árnyékolva, végül a fedő */
function tomb(g,V,p,o,sf){
 var L=p.t.r[0],a=(p.lo||0)*p.t.H,b=p.t.H,c=C(p.f||0),n=S(p.f||0),q=[],ter=0,e=0;
 function T1(x,y,z){return V((p.x||0)+x*c-y*n,(p.y||0)+x*n+y*c,z)}
 L.forEach(function(v){var t=0,N=v.length;for(var i=0;i<N;i+=2)t+=v[i]*v[(i+3)%N]-v[(i+2)%N]*v[i+1];if(A(t)>ter){ter=A(t);e=t>0?1:-1}});
 var F=L.map(function(v){var N=v.length/2,f=[],al=[],i;for(i=0;i<N;i++){f.push(T1(v[2*i],v[2*i+1],b));al.push(T1(v[2*i],v[2*i+1],a))}
  function nor(i){var A0=f[(i+N-1)%N],B=f[(i+2)%N],x=B[0]-A0[0],y=(B[1]-A0[1])/sf,l=h(x,y)||1;return[y*e/l,-x*e/l]}
  for(i=0;i<N;i++){var m=nor(i);if(m[1]<=0)continue;var k=(i+1)%N;q.push([f[i][1]+f[k][1],f[i],f[k],al[k],al[i],m[0],nor((i+N-1)%N)[1]<=0,nor(k)[1]<=0])}return f});
 q.sort(function(x,y){return x[0]-y[0]});g.lineWidth=o.w*1.5;
 q.forEach(function(w){var t=mx(0,mn(1,.62-.55*w[5])),r=function(x,y){return M.round(x+(y-x)*t)},sz='rgb('+r(143,212)+','+r(143,212)+','+r(138,207)+')';
  g.fillStyle=g.strokeStyle=sz;g.beginPath();for(var i=1;i<5;i++)g.lineTo(w[i][0],w[i][1]);g.closePath();g.fill();g.lineWidth=.7;g.stroke();
  g.lineWidth=o.w*1.4;g.strokeStyle=FEK;g.beginPath();g.moveTo(w[4][0],w[4][1]);g.lineTo(w[3][0],w[3][1]);if(w[6]){g.moveTo(w[1][0],w[1][1]);g.lineTo(w[4][0],w[4][1])}if(w[7]){g.moveTo(w[2][0],w[2][1]);g.lineTo(w[3][0],w[3][1])}g.stroke()});
 g.beginPath();F.forEach(function(f){f.forEach(function(k,i){i?g.lineTo(k[0],k[1]):g.moveTo(k[0],k[1])});g.closePath()});g.fillStyle='#d6d6d1';g.fill('evenodd');g.strokeStyle=FEK;g.lineWidth=o.w*1.3;g.stroke()}
function rajz(cv,j,o,s){
 var w=cv.clientWidth,H=cv.clientHeight;if(!w||!H)return;var d=mn(2,window.devicePixelRatio||1);if(cv.width!=(w*d|0)||cv.height!=(H*d|0)){cv.width=w*d|0;cv.height=H*d|0}
 var g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.globalAlpha=1;g.clearRect(0,0,w,H);
 var r=j.a(s),sf=S(o.d),cf=C(o.d),m=mn(w*o.sz/j.w,H*o.sm/(j.h*cf+(j.dp||1.7)*sf))*o.m,cx=w*o.x,cy=H*o.y+m*j.h*cf*(.5+(o.g-1)*.42),c=C(o.f),n=S(o.f),ox=j.ox||0,oy=j.oy||0,ut=null;
 function V(X,Y,Z){X-=ox;Y-=oy;return[cx+m*(X*c-Y*n),cy+m*((X*n+Y*c)*sf-Z*o.g*cf)]}
 g.lineJoin='round';
 if(o.a){var R=m*j.w*.64;g.save();g.translate(cx,cy);g.scale(1,sf*.95);var a=g.createRadialGradient(0,0,0,0,0,R);a.addColorStop(0,o.a);a.addColorStop(.55,o.a);a.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=.5*(r.arny===undefined?1:r.arny);g.fillStyle=a;g.beginPath();g.arc(0,0,R,0,7);g.fill();g.restore()}
 if(r.elott)r.elott(g,V,m,o);
 var l=[],sima=[];r.p.forEach(function(p,x){var t=targy(p.o,s.G,s.R);if(p.sima){p.t=t;sima.push(p);return}var db=p.v===undefined?t.n:mx(1,M.ceil(t.n*p.v)),kk=p.k===undefined||p.k<0?-1:mn(db-1,M.round(t.n*p.k));p.t=t;p.te=p.te||o.test;p.vo=p.vo||o.von;
  for(var i=0;i<db;i++){var u=(i+.5)/t.n,z=(p.zf?p.zf(u,t.H):u*t.H)+(p.z||0);if(o.be<1&&z>o.be*j.h)continue;l.push({z:z,u:u,i:i,p:p,b:i==kk||!!(p.kk&&p.kk(u,i,t.n)),x:x})}});
 l.sort(function(a,b){return a.z-b.z||a.x-b.x});
 l.forEach(function(q){var p=q.p,ro=p.rf?p.rf(q.u):1,ca=ro*C(p.f||0),sa=ro*S(p.f||0),X0=p.x||0,Y0=p.y||0;function T1(X,Y){var a=X0+X*ca-Y*sa,b=Y0+X*sa+Y*ca;return V(a,b,q.z+(p.tx||0)*a+(p.ty||0)*b)}
  var O=T1(0,0),U=T1(1,0),W=T1(0,1),ax=U[0]-O[0],ay=U[1]-O[1],bx=W[0]-O[0],by=W[1]-O[1],L=p.t.r[q.i];if(!p.gt){p.gt=szin(g,O[0]-m*p.t.R,O[0]+m*p.t.R,p.te);p.gv=szin(g,O[0]-m*p.t.R,O[0]+m*p.t.R,p.vo)}
  g.globalAlpha=p.af?p.af(q.u):p.a===undefined?1:p.a;g.beginPath();for(var k=0;k<L.length;k++){var v=L[k];for(var i=0;i<v.length;i+=2){var x=O[0]+v[i]*ax+v[i+1]*bx,y=O[1]+v[i]*ay+v[i+1]*by;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
  g.fillStyle=q.b?o.kek:p.gt;g.fill('evenodd');g.strokeStyle=q.b?o.kek:p.gv;g.lineWidth=o.w*(p.lw||1)*(q.b?1.6:1);g.stroke();if(!q.x)ut={L:L,O:O,ax:ax,ay:ay,bx:bx,by:by}});
 g.globalAlpha=1;
 sima.forEach(function(p){tomb(g,V,p,o,sf)});
 if(r.utan)r.utan(g,V,m,o,function(f){var L=ut.L.reduce(function(a,b){return b.length>a.length?b:a}),i=M.floor(f*L.length/2)*2;return[ut.O[0]+L[i]*ut.ax+L[i+1]*ut.bx,ut.O[1]+L[i]*ut.ay+L[i+1]*ut.by]})
}
var nyug=matchMedia('(prefers-reduced-motion:reduce)').matches,ujj=matchMedia('(hover:none)').matches;
function indit(cv){
 var q=cv.dataset,j=J[q.o];if(!j)return;
 var cs=getComputedStyle(cv),K=function(n,a){return(cs.getPropertyValue(n)||'').trim()||a},nagy=q.el!==undefined,fok=P/180,k0=q.k===undefined?.6:+q.k;
 var o={test:K('--rt','#fff'),von:K('--rv',FEK),kek:K('--rk','#1c3bff'),a:K('--ra',''),w:+K('--rw','1'),f:+(q.f||(j.fi===undefined?25:j.fi))*fok,d:+(q.d||j.d||27)*fok,g:1,be:1},s={t:0,e:0,q:0,k:k0,v:+(q.v||.55),G:nagy?(ujj?72:104):84,R:nagy&&ujj?.7:1};
 function meret(){o.m=+K('--rm','1');o.x=+K('--rx','.5');o.y=+K('--ry','.52');o.sz=+K('--rsz','.74');o.sm=+K('--rsm','.78')}
 meret();new ResizeObserver(function(){requestAnimationFrame(function(){meret();rajz(cv,j,o,s)})}).observe(cv);
 /* a képet menet közben is le lehet cserélni: a data-o új neve után cv.reteg() felépíti rétegenként, egyszer eljátssza, amit tud, aztán áll */
 var epul=0;
 cv.reteg=function(){j=J[q.o]||j;s.n=+(q.n||0);if(j===J.polc)return polcM();o.f=(j.fi===undefined?25:j.fi)*fok;o.d=(j.d||27)*fok;s.t=s.e=s.q=0;s.k=j===J.konyok?.4:k0;o.be=1;
  if(nyug||q.all!==undefined){rajz(cv,j,o,s);return}
  epul=.0001;o.be=.02;demo=j.c||3.2;kell()};
 if(q.n!==undefined)s.n=+q.n;
 /* a polc: rámutatásra előrejön a tekercs, kattintásra vagy koppintásra 'polc' eseményt küld a sorszámával. A lista marad a fő vezérlő, ez csak rövidebb út */
 function polcM(){if(nyug){s.em.forEach(function(e,i){e[0]=i===s.n||i===s.hv?1:0;e[1]=i===s.hv?1:0});rajz(cv,j,o,s)}else kell()}
 if(j===J.polc){s.hv=-1;s.em=TEK.map(function(_,i){return[i===s.n?1:0,0]});if(q.nevek!==undefined){s.nev=q.nevek.split('|');
  var hol=function(e){var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,k=-1;(s.hely||[]).forEach(function(c,i){if(x>=c[0]&&x<c[2]&&y>=c[1]&&y<c[3])k=i});return k},
   mut=function(k){if(k===s.hv)return;s.hv=k;cv.style.cursor=k<0?'':'pointer';polcM()};
  cv.addEventListener('pointermove',function(e){if(e.pointerType==='mouse')mut(hol(e))});cv.addEventListener('pointerleave',function(){mut(-1)});
  cv.addEventListener('click',function(e){var k=hol(e);if(k>=0)cv.dispatchEvent(new CustomEvent('polc',{detail:k,bubbles:true}))})}}
 if(nyug||q.all!==undefined){rajz(cv,j,o,s);return}
 var f0=o.f,rajta=false,lat=!nagy,fut=false,tp=0,ido=0,demo=0,mo=0,mc=0,go=0;
 function mozdul(dt){ /* igaz, amíg van mit rajzolni */
  var r=rajta||demo>0;demo-=dt;
  if(j.c){if(!r&&!s.t)return false;s.t+=dt;if(s.t>=j.c)s.t=r?s.t-j.c:0;s.e=s.t?1:0;s.q=s.t/j.c;return true}
  s.e+=((r?1:0)-s.e)*(1-M.exp(-dt*(r?5:4)));if(!r&&s.e<.004){if(!s.e)return false;s.e=0}s.t+=dt*s.e;return true}
 function lep(n){var dt=tp?mn(.05,(n-tp)/1000):.016;tp=n;
  if(epul){epul+=dt/.7;o.be=epul>=1?1:mx(.02,1-M.pow(1-epul,2));if(epul>=1)epul=0;rajz(cv,j,o,s);requestAnimationFrame(lep);return}
  if(j===J.polc){var moz=false;s.em.forEach(function(e,i){[i===s.n||i===s.hv,i===s.hv].forEach(function(v,x){var c=v?1:0,u=c-e[x];if(A(u)<.004)e[x]=c;else{e[x]+=u*(1-M.exp(-dt*(c?15:10)));moz=true}})});rajz(cv,j,o,s);if(moz)requestAnimationFrame(lep);else fut=false;return}
  var el=mozdul(dt);
  if(nagy){ido+=dt;var be=mn(1,ido/2.6);o.be=be<1?mx(.02,1-M.pow(1-be,2.2)):1;if(be==1&&!demo&&!j.forog)demo=j.c||3.4;s.k=k0+(.94-k0)*(.5+.5*S(ido*.55-1.2));mo+=(mc-mo)*.05;o.f=f0+(j.forog?ido*.16:.22*S(ido*.4))+mo*(j.forog?1:.4);
   var r=cv.getBoundingClientRect(),p=mx(0,mn(1,-r.top/(r.height*.8)));go+=(p-go)*.14;o.g=1+go*(j.forog?2.4:1.2)}
  rajz(cv,j,o,s);if(nagy?lat:el)requestAnimationFrame(lep);else fut=false}
 function kell(){if(!fut){fut=true;tp=0;requestAnimationFrame(lep)}}
 var ke=cv.closest('figure,a')||cv;
 function be(){rajta=true;kell()}function ki(){rajta=false}
 ke.addEventListener('pointerenter',function(e){if(e.pointerType=='mouse')be()});ke.addEventListener('pointerleave',ki);
 ke.addEventListener('focusin',function(e){if(e.target.matches(':focus-visible'))be()});ke.addEventListener('focusout',ki);
 if(nagy){addEventListener('pointermove',function(e){if(e.pointerType=='mouse')mc=(e.clientX/innerWidth-.5)*1.5},{passive:true});new IntersectionObserver(function(e){lat=e[0].isIntersecting;if(lat)kell()}).observe(cv)}
 else if(q.mind!==undefined)new IntersectionObserver(function(e){e[e.length-1].isIntersecting?be():ki()}).observe(cv);
 /* telefonon nincs egérmutató: ott az mozog, ami éppen a képernyő közepén van */
 else if(ujj)new IntersectionObserver(function(e){e[e.length-1].isIntersecting?be():ki()},{rootMargin:'-42% 0px -42% 0px'}).observe(cv);
}
/* ami a képernyőhöz közel van, az azonnal elkészül, a többi sorban, a böngésző szabad pillanataiban: gyors görgetésnél se legyen üres doboz */
function kezd(){var l=[].slice.call(document.querySelectorAll('canvas.rt')),kesz=new Set(),egy=function(c){if(!kesz.has(c)){kesz.add(c);indit(c)}},io=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){io.unobserve(x.target);egy(x.target)}})},{rootMargin:'500px'});l.forEach(function(c){io.observe(c)});var ido=window.requestIdleCallback?function(f){requestIdleCallback(f,{timeout:900})}:function(f){setTimeout(f,60)};(function kov(){while(l.length&&kesz.has(l[0]))l.shift();if(l.length)ido(function(){egy(l.shift());kov()})})()}
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(kezd);
/* alsó sáv: a nyitókép után jelenik meg, a kalkulátornál eltűnik, és átveszi a kiszámolt árat */
var sv=document.querySelector('.sav');if(sv){var ny=document.querySelector('.hero'),ka=document.getElementById('arajanlat'),la=document.querySelector('footer'),al={n:1,k:0,l:0},fr=function(){sv.classList.toggle('be',!al.n&&!al.k&&!al.l)};
 [[ny,'n'],[ka,'k'],[la,'l']].forEach(function(p){if(p[0])new IntersectionObserver(function(e){al[p[1]]=e[0].isIntersecting;fr()}).observe(p[0])});
 var to=document.getElementById('tot'),pf=document.getElementById('priceH'),sz=sv.querySelector('.s'),er=sz&&sz.innerHTML;if(to&&pf&&sz)new MutationObserver(function(){sz.innerHTML=pf.classList.contains('on')?'Becsült ár <b>'+to.textContent.replace(/[<>&]/g,'')+'</b>':er}).observe(pf,{subtree:true,childList:true,characterData:true,attributes:true})}
})();

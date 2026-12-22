/* ESNTLS CLUB Christmas theme. Looks only: no prices, stock, delivery or checkout.
   Turn it off: set ON to false. It also stops by itself after LAST_DAY (UK time).
   Loaded straight after <body> on index.html, product.html and support.html. */
(function(){
  const ON=true;
  const LAST_DAY='2027-01-01';
  const ukToday=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  if(!ON||ukToday>LAST_DAY)return;

  const svg=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  const hat=svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 26"><path d="M5 19C7 9 13 3 20 4c5 .6 8 4 8.500 9l-4-2.500c.5 3 .5 6-.5 8.500z" fill="#d0202e"/><path d="M24.500 10.500C22 8 19 7.500 16.500 8" fill="none" stroke="#a31420" stroke-width="1.200" stroke-linecap="round"/><rect x="2" y="17.500" width="25" height="6.500" rx="3.250" fill="#fff" stroke="#d9dde0" stroke-width=".8"/><circle cx="28" cy="14.500" r="3.200" fill="#fff" stroke="#d9dde0" stroke-width=".8"/></svg>');
  const bulb=(x,y,c)=>`<rect x="${x-1.5}" y="${y}" width="3" height="3" fill="#0b2c1e"/><ellipse cx="${x}" cy="${y+6}" rx="2.700" ry="3.800" fill="${c}"/>`;
  const lights=svg(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="18" viewBox="0 0 120 18"><path d="M0 0Q30 11 60 0T120 0" fill="none"/><path d="M0 0Q30 11 60 0Q90 11 120 0" fill="none" stroke="#0b2c1e" stroke-width="1.200"/>${bulb(15,4,'#d0202e')}${bulb(45,4,'#f2b632')}${bulb(75,4,'#2faa3f')}${bulb(105,4,'#f2b632')}</svg>`);
  const flakes=[[18,22,1.6],[62,88,1.1],[104,40,2],[148,128,1.3],[186,64,1.7],[34,150,1.9],[92,170,1.2],[168,188,1.5],[126,8,1]]
    .map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const snow=svg(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" fill="#fff">${flakes}</svg>`);

  const style=document.createElement('style');
  style.id='christmas-theme';
  style.textContent=`
.xmas-bar{position:relative;z-index:51;background:#0f3d2a;color:#fff;text-align:center;font:700 12px/1.3 'DM Sans',system-ui,sans-serif;padding:calc(6px + env(safe-area-inset-top)) 12px 6px}
.xmas-bar::after{content:'';position:absolute;left:0;right:0;top:100%;height:18px;background:${lights} repeat-x center top;pointer-events:none}
.hd{padding-top:12px!important}
.hd-logo{position:relative}
.hd-logo::after{content:'';position:absolute;left:-8px;top:-10px;width:22px;height:18px;background:${hat} center/contain no-repeat;transform:rotate(-14deg);pointer-events:none}
.tab[aria-selected=true] .ring{border-color:#c21f2c}
.intro{position:relative;isolation:isolate;overflow:hidden;max-width:none;background:#0f3d2a;color:#fff;padding:18px 16px 20px}
.intro::before{content:'’Tis the season';display:block;color:#f2c85b;font-size:12.5px;font-weight:700;margin-bottom:4px}
.intro::after{content:'';position:absolute;z-index:-1;left:0;right:0;top:-200px;bottom:0;background:${snow};opacity:.6;animation:xmas-snow 16s linear infinite;pointer-events:none}
.intro p{color:#d5e4db}
@keyframes xmas-snow{to{transform:translateY(200px)}}
@media(prefers-reduced-motion:reduce){.intro::after{animation:none}}`;
  document.head.appendChild(style);

  const theme=document.querySelector('meta[name="theme-color"]');
  if(theme)theme.content='#0f3d2a';
  const bar=document.createElement('div');
  bar.className='xmas-bar';
  bar.textContent='Merry Christmas from ESNTLS CLUB';
  document.body.prepend(bar);
})();

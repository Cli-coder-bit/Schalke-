(() => {
  const SECRET = "mi sento un pirata giocoso";
  const COLORS = ["#39a9ff", "#53d769", "#ffd447", "#ff914d", "#b879ff"];
  const W = 360, H = 480, R = 15, STEP_X = 30, STEP_Y = 26;
  let root = null, canvas, ctx, board, current, next, score, shots, aim, gameOver;
  const rand = () => Math.floor(Math.random() * COLORS.length);
  const key = (r,c) => r + ":" + c;
  const center = (r,c) => ({ x: 18 + c * STEP_X + (r % 2 ? 15 : 0), y: 22 + r * STEP_Y });
  function reset() {
    board = new Map();
    for (let r=0;r<6;r++) for(let c=0;c<11-(r%2);c++) board.set(key(r,c), rand());
    current=rand(); next=rand(); score=0; shots=0; gameOver=false;
    aim={x:W/2,y:100}; draw();
  }
  function neighbours(r,c) {
    const offsets = r%2 ? [[0,-1],[0,1],[-1,0],[-1,1],[1,0],[1,1]] : [[0,-1],[0,1],[-1,-1],[-1,0],[1,-1],[1,0]];
    return offsets.map(([dr,dc])=>[r+dr,c+dc]);
  }
  function nearest(x,y) {
    let best=null, dist=Infinity;
    for(let r=0;r<18;r++) for(let c=0;c<11;c++) {
      if(board.has(key(r,c))) continue;
      const p=center(r,c), d=Math.hypot(p.x-x,p.y-y);
      if(d<dist){dist=d;best=[r,c];}
    }
    return best;
  }
  function group(startR,startC,color) {
    const found=new Set(), stack=[[startR,startC]];
    while(stack.length) {
      const [r,c]=stack.pop(), k=key(r,c);
      if(found.has(k)||board.get(k)!==color) continue;
      found.add(k);
      neighbours(r,c).forEach(([nr,nc])=>{if(nr>=0&&nr<18&&nc>=0&&nc<11)stack.push([nr,nc]);});
    }
    return found;
  }
  function settle(x,y) {
    const spot=nearest(x,y);
    if(!spot){gameOver=true;return;}
    const [r,c]=spot; board.set(key(r,c),current);
    const match=group(r,c,current);
    if(match.size>=3){match.forEach(k=>board.delete(k));score+=match.size*10;}
    else if(r>=15){gameOver=true;}
    current=next; next=rand(); shots++;
    if([...board.keys()].some(k=>Number(k.split(":")[0])>=14)) {
      if(shots%7===0) gameOver=true;
    }
    draw();
  }
  function shoot(tx,ty) {
    if(gameOver)return;
    const sx=W/2, sy=H-35;
    let dx=tx-sx, dy=ty-sy;
    if(dy> -25) dy=-25;
    const len=Math.hypot(dx,dy)||1; dx/=len;dy/=len;
    let x=sx,y=sy;
    for(let i=0;i<240;i++) {
      x+=dx*3;y+=dy*3;
      if(x<R){x=R;dx=Math.abs(dx);}
      if(x>W-R){x=W-R;dx=-Math.abs(dx);}
      if(y<R){y=R;break;}
      let hit=false;
      for(const [k] of board) {
        const [r,c]=k.split(":").map(Number), p=center(r,c);
        if(Math.hypot(x-p.x,y-p.y)<R*2-1){hit=true;break;}
      }
      if(hit)break;
    }
    settle(x,y);
  }
  function trajectory(tx,ty) {
    const sx=W/2,sy=H-35;
    let dx=tx-sx,dy=ty-sy;
    if(dy>-25)dy=-25;
    const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
    let x=sx,y=sy;
    const points=[{x,y}];
    for(let i=0;i<240;i++){
      x+=dx*3;y+=dy*3;
      if(x<R){x=R;dx=Math.abs(dx);}
      if(x>W-R){x=W-R;dx=-Math.abs(dx);}
      if(y<R){y=R;points.push({x,y});break;}
      let hit=false;
      for(const [k] of board){
        const [r,c]=k.split(":").map(Number),p=center(r,c);
        if(Math.hypot(x-p.x,y-p.y)<R*2-1){hit=true;break;}
      }
      if(i%3===0)points.push({x,y});
      if(hit)break;
    }
    return points;
  }
  function draw() {
    if(!ctx)return;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle="#100b1b";ctx.fillRect(0,0,W,H);
    for(const [k,color] of board){const [r,c]=k.split(":").map(Number),p=center(r,c);bubble(p.x,p.y,color);}
    const sx=W/2,sy=H-35;
    // Traccia la traiettoria prevista, includendo i rimbalzi sulle pareti.
    const path=trajectory(aim.x,aim.y);
    ctx.save();
    ctx.setLineDash([5,5]);
    ctx.strokeStyle="#fff2a8";
    ctx.lineWidth=2;
    ctx.beginPath();
    path.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ctx.save();ctx.translate(sx,sy);
    const a=Math.atan2(aim.y-sy,aim.x-sx);
    ctx.rotate(a);
    ctx.fillStyle="#d8c0f4";ctx.strokeStyle="#9f72d2";ctx.lineWidth=3;
    ctx.beginPath();ctx.roundRect(-9,-42,18,42,7);ctx.fill();ctx.stroke();
    ctx.restore();
    bubble(sx,sy,current);
    bubble(315,sy,next);
    ctx.fillStyle="#f1ddff";ctx.font="bold 13px Arial";
    ctx.fillText("PROSSIMA",287,sy-27);
    ctx.fillText("PUNTI "+score,12,H-13);
    ctx.fillText("TIRI "+shots,12,18);
    if(gameOver){
      ctx.fillStyle="#090611cc";ctx.fillRect(0,0,W,H);
      ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold 25px Arial";
      ctx.fillText("PARTITA FINITA!",W/2,H/2-8);
      ctx.font="15px Arial";ctx.fillText("Premi Ricomincia per giocare ancora",W/2,H/2+20);ctx.textAlign="left";
    }
  }
  function bubble(x,y,color) {
    const g=ctx.createRadialGradient(x-R/3,y-R/3,2,x,y,R);
    g.addColorStop(0,"#ffffff");g.addColorStop(.22,COLORS[color]);g.addColorStop(1,"#17102b");
    ctx.beginPath();ctx.arc(x,y,R,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle="#ffffff66";ctx.lineWidth=1.5;ctx.stroke();
  }
  function close(){if(root)root.remove();root=null;canvas=null;ctx=null;}
  async function launchNotification(){
    if(!("Notification" in window)) return false;

    let permission = Notification.permission;
    if(permission === "default"){
      try {
        permission = await Notification.requestPermission();
      } catch(error) {
        return false;
      }
    }
    if(permission !== "granted") return false;

    // Una sola notifica per pressione del pulsante; nessuna emoji o bandierina.
    const options = {
      body: "ARRR!",
      tag: "schalke-pirate-assault",
      renotify: false
    };

    // Su Android la notifica va mostrata dal Service Worker.
    if("serviceWorker" in navigator){
      try {
        const registration = await navigator.serviceWorker.ready;
        if(registration && registration.showNotification){
          await registration.showNotification("SCHALKE AI", options);
          return true;
        }
      } catch(error) {
        // Se il Service Worker non è disponibile, prova il metodo del browser.
      }
    }

    try {
      new Notification("SCHALKE AI", options);
      return true;
    } catch(error) {
      return false;
    }
  }
  function open(){
    if(root)return;
    root=document.createElement("section");root.className="pirate-game";
    root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");
    root.innerHTML=`<div class="pirate-card pirate-shooter" style="text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:65vh;gap:22px;padding:28px 20px;">
      <div class="pirate-kicker">🏴‍☠️ EASTER EGG SBLOCCATO</div>
      <h2 style="font-size:clamp(28px,8vw,42px);margin:0;">PRONTO ALL'ARREMBAGGIO?</h2>
      <button class="pirate-notify" type="button" style="display:block;width:100%;max-width:340px;min-height:100px;font-size:clamp(23px,6vw,32px);font-weight:900;padding:24px 18px;border-radius:20px;cursor:pointer;">LANCIA L'ASSALTO!</button>
    </div>`;
    document.body.appendChild(root);
    root.querySelector(".pirate-notify").addEventListener("click",async()=>{
      const button=root.querySelector(".pirate-notify");
      button.disabled=true;button.textContent="ALL'ARREMBAGGIO!";
      await launchNotification();
      close();
      openGame();
    });
    root.addEventListener("click",e=>{if(e.target===root)close();});
  }
  function openGame(){
    if(root)return;
    root=document.createElement("section");root.className="pirate-game";
    root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");
    root.innerHTML=`<div class="pirate-card pirate-shooter">
      <button class="pirate-close" type="button" aria-label="Chiudi gioco">✕</button>
      <div class="pirate-kicker">🏴‍☠️ EASTER EGG SBLOCCATO</div>
      <h2>PIRATA GIOCOSO!</h2>
      <p>Mira e spara dal cannone: abbina almeno 3 palline dello stesso colore!</p>
      <canvas class="pirate-canvas" width="360" height="480" aria-label="Campo da gioco Bubble Shooter"></canvas>
      <div class="pirate-actions"><button class="pirate-reset" type="button">↻ Ricomincia</button><button class="pirate-done" type="button">Torna alla chat</button></div>
      <small>Usa il mouse o tocca il punto verso cui vuoi sparare.</small>
    </div>`;
    document.body.appendChild(root);
    canvas=root.querySelector("canvas");ctx=canvas.getContext("2d");
    const point=e=>{const rect=canvas.getBoundingClientRect();return{x:(e.clientX-rect.left)*W/rect.width,y:(e.clientY-rect.top)*H/rect.height};};
    let touchAiming=false;
    canvas.addEventListener("pointerdown",e=>{
      e.preventDefault();
      const p=point(e);aim=p;
      if(e.pointerType==="touch"){
        touchAiming=true;
        canvas.setPointerCapture(e.pointerId);
        draw();
      } else {
        shoot(p.x,p.y);
      }
    });
    canvas.addEventListener("pointermove",e=>{
      if(e.pointerType==="touch"&&!touchAiming)return;
      aim=point(e);draw();
    });
    canvas.addEventListener("pointerup",e=>{
      if(e.pointerType!=="touch"||!touchAiming)return;
      e.preventDefault();
      const p=point(e);aim=p;touchAiming=false;shoot(p.x,p.y);
    });
    canvas.addEventListener("pointercancel",()=>{touchAiming=false;});
    root.querySelector(".pirate-close").addEventListener("click",close);
    root.querySelector(".pirate-done").addEventListener("click",close);
    root.querySelector(".pirate-reset").addEventListener("click",reset);
    root.addEventListener("click",e=>{if(e.target===root)close();});
    reset();
  }
  window.SchalkePirateEgg={open,matches:text=>String(text).normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase()===SECRET};
})();
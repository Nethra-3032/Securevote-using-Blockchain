document.addEventListener("DOMContentLoaded", () => {
  const holder = document.getElementById("candidates");
  const livePanel = document.getElementById("livePanel");
  const banner = document.getElementById("winnerBanner");

  function renderLive(){
    const c = JSON.parse(localStorage.getItem("candidates")||"[]");
    livePanel.innerHTML="<b>Live Votes</b><hr>"+
      c.map(x=>`${x.name}: ${x.votes}`).join("<br>");

    if(localStorage.getItem("closed")){
      const w=c.reduce((a,b)=>a.votes>b.votes?a:b);
      banner.style.display="block";
      banner.innerText="🏆 Winner: "+w.name;
    }
  }

  const candidates = JSON.parse(localStorage.getItem("candidates")||"[]");
  candidates.forEach((c,i)=>{
    const box=document.createElement("a-box");
    box.classList.add("clickable");
    box.setAttribute("position",`0 ${2-i*1.6} -3`);
    box.setAttribute("width","3");
    box.setAttribute("height","1.2");
    box.setAttribute("depth","0.4");
    box.setAttribute("material","color:#ff4fa3;emissive:#ff9ad5;emissiveIntensity:0.9");

    const t=document.createElement("a-text");
    t.setAttribute("value",c.name);
    t.setAttribute("align","center");
    t.setAttribute("color","#fff");
    t.setAttribute("scale","1.6 1.6 1.6");
    t.setAttribute("position","0 0 0.3");

    box.appendChild(t);
    box.onclick=()=>{
      castVote(i);
      document.getElementById("receiptBtn").style.display="block";
      renderLive();
    };
    holder.appendChild(box);
  });

  renderLive();
  setInterval(renderLive,2000);
});

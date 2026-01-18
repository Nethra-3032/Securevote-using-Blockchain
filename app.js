function sha256(x){return CryptoJS.SHA256(x).toString();}

/* ================= WALLET ================= */
async function connectWallet(){
  if (!window.ethereum) {
    alert("Install MetaMask");
    return;
  }

  const accounts = await ethereum.request({ method: "eth_requestAccounts" });

  if (accounts.length > 0) {
    wallet.innerText = "Wallet Connected: " + accounts[0];
  } else {
    wallet.innerText = "Wallet Not Connected";
  }
}

/* ================= REGISTER ================= */
function registerVoter(){
  let users = JSON.parse(localStorage.getItem("users") || "[]");

  if(users.find(u => u.mobile === r_mobile.value)){
    alert("Mobile already registered");
    return;
  }

  users.push({
    name: r_name.value,
    mobile: r_mobile.value,
    pass: r_pass.value
  });

  localStorage.setItem("users", JSON.stringify(users));
  alert("Registered successfully");
}

/* ================= LOGIN ================= */
async function login(){
  if (!window.ethereum) return alert("MetaMask not found");

  const accounts = await ethereum.request({ method: "eth_accounts" });
  if (!accounts.length) return alert("Connect MetaMask first");

  if(roleSelect.value === "admin"){
    if(l_mobile.value === "nethra" && l_pass.value === "123"){
      location.href = "admin.html";
      return;
    }
    return alert("Invalid admin credentials");
  }

  let users = JSON.parse(localStorage.getItem("users") || "[]");
  let voter = users.find(
    u => u.mobile === l_mobile.value && u.pass === l_pass.value
  );

  if(!voter) return alert("Invalid voter login");

  localStorage.setItem("currentUser", JSON.stringify(voter));
  location.href = "vote.html";
}

/* ================= ADMIN ================= */
function startElection(){
  const name = electionName.value.trim();
  if(!name) return alert("Enter election name");

  localStorage.setItem("electionActive","yes");
  localStorage.setItem("electionName",name);

  localStorage.setItem("candidates", JSON.stringify([]));
  localStorage.setItem("votes", JSON.stringify([]));
  localStorage.removeItem("closed");
  localStorage.removeItem("winner");

  renderCandidates();
  alert("New election started");
}

function addCandidate(){
  if(localStorage.getItem("electionActive") !== "yes")
    return alert("Start election first");

  let c = JSON.parse(localStorage.getItem("candidates") || "[]");
  if(!candidate.value.trim()) return;

  c.push({ name: candidate.value.trim(), votes: 0 });
  localStorage.setItem("candidates", JSON.stringify(c));
  candidate.value = "";
  renderCandidates();
}

function renderCandidates(){
  const list = document.getElementById("candidates");
  if(!list) return;

  const c = JSON.parse(localStorage.getItem("candidates") || "[]");

  if(!c.length){
    list.innerHTML = "<li>No candidates for this election</li>";
    return;
  }

  list.innerHTML = c.map((x,i)=>`
    <li>
      ${i+1}. ${x.name}
      <button onclick="deleteCandidate(${i})"
        style="margin-left:10px;background:#ff4fa3;border:none;
        border-radius:6px;color:white;padding:4px 10px;cursor:pointer">
        ❌ Delete
      </button>
    </li>
  `).join("");
}

function deleteCandidate(index){
  if(localStorage.getItem("closed"))
    return alert("Cannot delete after voting ends");

  let c = JSON.parse(localStorage.getItem("candidates") || "[]");
  if(!c[index]) return;

  if(!confirm(`Delete "${c[index].name}"?`)) return;

  c.splice(index,1);
  localStorage.setItem("candidates", JSON.stringify(c));
  renderCandidates();
}

function endVoting(){
  localStorage.setItem("closed","yes");

  let c = JSON.parse(localStorage.getItem("candidates") || "[]");
  if(!c.length) return alert("No candidates");

  let winner = c.reduce((a,b)=>a.votes>b.votes?a:b);
  localStorage.setItem("winner", winner.name);

  let history = JSON.parse(localStorage.getItem("electionHistory") || "[]");
  history.push({
    year: new Date().getFullYear(),
    name: localStorage.getItem("electionName"),
    winner: winner.name
  });

  localStorage.setItem("electionHistory", JSON.stringify(history));
  localStorage.setItem("electionActive","no");

  alert("Election ended. Winner: " + winner.name);
  renderWinner();
}

function renderWinner(){
  const t = document.getElementById("winnerText");
  const w = localStorage.getItem("winner");
  if(t && w) t.innerText = "🏆 Winner: " + w;
}

/* ================= VOTING ================= */
function castVote(index){
  if(localStorage.getItem("closed"))
    return alert("Voting closed");

  let voter = JSON.parse(localStorage.getItem("currentUser"));
  let votes = JSON.parse(localStorage.getItem("votes") || "[]");

  if(votes.find(v => v.mobile === voter.mobile))
    return alert("You already voted");

  let c = JSON.parse(localStorage.getItem("candidates"));
  if(!c[index]) return alert("Candidate not available");

  c[index].votes++;
  localStorage.setItem("candidates", JSON.stringify(c));

  votes.push({
    mobile: voter.mobile,
    time: new Date().toLocaleString()
  });

  localStorage.setItem("votes", JSON.stringify(votes));
  generateReceipt(voter, c[index].name);
}

/* ================= RECEIPT ================= */
function generateReceipt(voter, candidate){
  const receipt = {
    voter: voter.mobile,
    candidate,
    time: new Date().toLocaleString(),
    election: localStorage.getItem("electionName")
  };

  localStorage.setItem("lastReceipt", JSON.stringify(receipt));
  createReceiptPDF(receipt, true);
}

function createReceiptPDF(data, autoDownload=false){
  const pdf = new jspdf.jsPDF();

  pdf.setFillColor(255,79,163);
  pdf.rect(0,0,210,30,"F");

  pdf.setTextColor(255,255,255);
  pdf.setFontSize(18);
  pdf.text("SecureVote Receipt",20,20);

  pdf.setTextColor(0,0,0);
  pdf.setFontSize(13);
  pdf.text(`Election: ${data.election}`,20,50);
  pdf.text(`Voter Mobile: ${data.voter}`,20,65);
  pdf.text(`Voted For: ${data.candidate}`,20,80);
  pdf.text(`Time: ${data.time}`,20,95);

  pdf.save(autoDownload ? "Vote_Receipt.pdf" : "Vote_Receipt_Copy.pdf");
}

function downloadLastReceipt(){
  const data = localStorage.getItem("lastReceipt");
  if(!data) return alert("No receipt available");
  createReceiptPDF(JSON.parse(data), false);
}

/* ================= DOWNLOADS ================= */
function downloadVoterList(){
  const pdf = new jspdf.jsPDF();
  const v = JSON.parse(localStorage.getItem("votes") || "[]");

  pdf.text("Voter List",20,20);
  let y = 40;
  v.forEach(x=>{
    pdf.text(`${x.mobile} - ${x.time}`,20,y);
    y+=10;
  });

  pdf.save("Voters.pdf");
}

function downloadElectionHistory(){
  const h = JSON.parse(localStorage.getItem("electionHistory") || "[]");
  const pdf = new jspdf.jsPDF();

  pdf.text("Election History",20,20);
  let y = 40;
  h.forEach(x=>{
    pdf.text(`${x.year} - ${x.name} - ${x.winner}`,20,y);
    y+=10;
  });

  pdf.save("Election_History.pdf");
}

function viewHistory(){
  const box = document.getElementById("historyBox");
  const h = JSON.parse(localStorage.getItem("electionHistory") || "[]");

  box.innerHTML = h.length
    ? h.map(x=>`${x.year} – ${x.name} 🏆 ${x.winner}<hr>`).join("")
    : "No history available";
}



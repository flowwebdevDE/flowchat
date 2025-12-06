const API="https://twilight-hall-d5a9.red-dawn-bec6.workers.dev";
let currentUser=null;
let selectedChatUser=null;
let chatListData=[];
let pollInterval=null;

const loginOverlay=document.getElementById('loginOverlay');
const loginError=document.getElementById('loginError');
const registerError=document.getElementById('registerError');
const chatList=document.getElementById('chatList');
const contactsPage=document.getElementById('contactsPage');
const chatWindow=document.getElementById('chatWindow');
const messagesDiv=document.getElementById('messages');
const msgInput=document.getElementById('msgInput');

// Login
async function login(){
  const username=document.getElementById('loginUsername').value;
  const password=document.getElementById('loginPassword').value;
  try{
    const res=await fetch(API+"/login",{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
    const data=await res.json();
    if(data.ok){
      currentUser=data.userId;
      loginOverlay.style.display='none';
      await loadChatList();
      showChatList();
      startPolling();
    } else loginError.innerText=data.error;
  } catch(e){ loginError.innerText="Fehler: "+e.message; }
}

// Register
async function register(){
  const username=document.getElementById('newUsername').value;
  const password=document.getElementById('newPassword').value;
  try{
    const res=await fetch(API+"/register",{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
    const data=await res.json();
    if(data.ok){ alert("Nutzer erstellt! Jetzt einloggen."); }
    else registerError.innerText=data.error;
  } catch(e){ registerError.innerText="Fehler: "+e.message; }
}

// Logout
function logout(){ location.reload(); }

// Load chat list
async function loadChatList(){
  const res=await fetch(API+"/users?exclude="+currentUser);
  const users=await res.json();
  chatListData=users.map(u=>({
    userId:u.userId,
    username:u.username,
    lastMsg:'',
    messages:[],
    avatar:'https://i.pravatar.cc/150?u='+u.userId
  }));
  renderChatList();
}

// Render chat list (nur Übersicht)
function renderChatList(){
  chatList.innerHTML='';
  chatListData.forEach(c=>{
    if(c.userId === currentUser) return; // eigenen User ausschließen
    const div=document.createElement('div');
    div.className='chatItem';
    div.innerHTML=`<img src="${c.avatar}"><div class="chatInfo"><span class="chatName">${c.username}</span><span class="chatLast">${c.lastMsg}</span></div>`;
    div.onclick=()=>{ selectedChatUser=c.userId; showChat(); loadMessages(); };
    chatList.appendChild(div);
  });
}

// Show Chat List
function showChatList(){
  chatList.classList.remove('hidden');
  chatWindow.classList.add('hidden');
  contactsPage.classList.add('hidden');
}

// Show chat window
function showChat(){
  chatWindow.classList.remove('hidden');
  chatList.classList.add('hidden');
  contactsPage.classList.add('hidden');
}

// Show contacts
async function showContacts(){
  chatWindow.classList.add('hidden'); 
  chatList.classList.add('hidden'); 
  contactsPage.classList.remove('hidden');

  const res=await fetch(API+"/users?exclude="+currentUser);
  const users=await res.json();
  contactsPage.innerHTML='';
  users.forEach(u=>{
    const div=document.createElement('div');
    div.className='contactItem';
    div.innerHTML=`<img src="https://i.pravatar.cc/150?u=${u.userId}"><div class="chatInfo"><span class="chatName">${u.username}</span></div>`;
    contactsPage.appendChild(div);
  });
}

// Load messages (inkl. eigener Nachrichten)
async function loadMessages(){
  if(!currentUser || !selectedChatUser) return;
  try{
    const res = await fetch(`${API}/get?userId=${currentUser}`);
    const msgs = await res.json();

    // Filter für aktuellen Chatpartner
    const chatMsgs = msgs.filter(m =>
      (m.senderId === currentUser && m.receiverId === selectedChatUser) ||
      (m.senderId === selectedChatUser && m.receiverId === currentUser)
    );

    const chat = chatListData.find(c => c.userId === selectedChatUser);
    if(chat){
      chat.messages = chatMsgs;
      chat.lastMsg = chatMsgs.length ? chatMsgs[chatMsgs.length-1].encMsg : '';
    }

    renderMessages();
    renderChatList();
  } catch(e){ console.error(e); }
}

// Render messages
function renderMessages(){
  if(!selectedChatUser) return;
  const chat = chatListData.find(c => c.userId === selectedChatUser);
  if(!chat) return;

  messagesDiv.innerHTML = '';
  chat.messages.forEach(m => {
    const div = document.createElement('div');
    div.className = 'message ' + (m.senderId === currentUser ? 'self' : 'other');
    const time = new Date(m.timestamp).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
    div.innerHTML = `<strong>${m.senderId===currentUser?'Du':'@'+m.senderId}</strong><br>${m.encMsg}<div class="timestamp">${time}</div>`;
    messagesDiv.appendChild(div);
  });

  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Send message
async function sendMessage(){
  if(!selectedChatUser || !msgInput.value) return;
  const msg=msgInput.value;
  try{
    await fetch(API+"/send",{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({senderId:currentUser,receiverId:selectedChatUser,encMsg:msg})});
    msgInput.value=''; 
    loadMessages();
  } catch(e){ console.error(e); }
}

// Polling
function startPolling(){ 
  if(pollInterval) clearInterval(pollInterval); 
  loadMessages(); 
  pollInterval=setInterval(loadMessages,2000); 
}

// Event listeners
document.getElementById('loginBtn').onclick=login;
document.getElementById('registerBtn').onclick=register;
document.getElementById('logoutBtn').onclick=logout;
document.getElementById('contactsBtn').onclick=showContacts;
document.getElementById('sendBtn').onclick=sendMessage;
msgInput.addEventListener('keypress',e=>{ if(e.key==='Enter') sendMessage(); });

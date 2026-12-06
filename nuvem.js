import {initializeApp} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,createUserWithEmailAndPassword,deleteUser,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import {getFirestore,collection,doc,getDoc,setDoc,addDoc,updateDoc,deleteField,onSnapshot} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

// Identifica o projeto; não é senha. Quem protege os dados são o login e as regras do Firestore.
const app=initializeApp({
  apiKey:"AIzaSyA-SOae69IAuF8DstqkjK7pZVJgHBZrtOw",
  authDomain:"teras-fc.firebaseapp.com",
  projectId:"teras-fc",
  storageBucket:"teras-fc.firebasestorage.app",
  messagingSenderId:"352092761339",
  appId:"1:352092761339:web:37e7e295cf6de96702d45e"
});
const auth=getAuth(app),db=getFirestore(app);
const mesAtual=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}`};
const redesenhar=()=>{aplicar();desenhar()};

// parte aberta
onSnapshot(collection(db,"membros"),s=>{S.perfis={};s.forEach(d=>S.perfis[d.id]=d.data());redesenhar()},e=>console.warn("elenco:",e.code));
onSnapshot(doc(db,"publico","lideres"),d=>{S.lideres=d.data()?.mes===mesAtual()?d.data().slots:[];desenhar()},e=>console.warn("líderes:",e.code));

// a Ordem
let parar=[];
function ouvir(){
  const prontos=new Set();
  const ver=(ref,nome,usar)=>new Promise((ok,erro)=>parar.push(onSnapshot(ref,s=>{usar(s);prontos.add(nome);ok();if(prontos.size===4)desenhar()},erro)));
  return Promise.all([
    ver(collection(db,"roles"),"roles",s=>S.novos=s.docs.map(d=>({...d.data(),id:d.id}))),
    ver(collection(db,"presencas"),"presencas",s=>{S.vai={};s.forEach(d=>S.vai[d.id]=d.data())}),
    ver(collection(db,"enquetes"),"enquetes",s=>S.enq=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.criada-a.criada)),
    ver(collection(db,"gols"),"gols",s=>{S.gols={};s.forEach(d=>S.gols[d.id]=d.data())})
  ]);
}
function esquecer(){parar.forEach(f=>f());parar=[];dentro=false;Object.assign(S,{novos:[],vai:{},enq:[],gols:{}});desenhar()}

// o Firebase pede um e-mail; o site monta um interno a partir do usuário
const DOMINIO="@teras.fc";
const nomeDe=u=>u.email.split("@")[0];
const botao=$("#entrarBtn"),alternar=$("#alternar");
let criando=false,ocupado=false;
function formulario(){
  const u=auth.currentUser;
  $("#campos").hidden=!!u;
  $("#repete").hidden=!criando;
  $("#senha").autocomplete=criando?"new-password":"current-password";
  botao.textContent=u?`Continuar como ${nomeDe(u)}`:criando?"Criar senha":"Entrar";
  alternar.textContent=u?"Usar outro usuário":criando?"Já tenho senha":"Primeiro acesso? Criar senha";
}
const limpar=()=>{$("#senha").value=$("#repete").value=""};
alternar.onclick=async()=>{$("#erro").textContent="";limpar();
  if(auth.currentUser)await signOut(auth);else criando=!criando;
  formulario()};
const MENSAGENS={
  "auth/invalid-credential":"Usuário ou senha errados.",
  "auth/email-already-in-use":"Esse usuário já tem senha. Toque em “Já tenho senha”.",
  "auth/weak-password":"A senha precisa de pelo menos 6 caracteres.",
  "auth/too-many-requests":"Muitas tentativas. Espere um pouco.",
  "auth/network-request-failed":"Sem conexão. Confira a internet."
};
$("#login").onsubmit=async e=>{
  e.preventDefault();if(ocupado)return;
  $("#erro").textContent="";
  const dizer=t=>$("#erro").textContent=t;
  let user=auth.currentUser;
  const nome=$("#usuario").value.trim().toLowerCase(),senha=$("#senha").value;
  if(!user){
    if(!/^[a-z0-9_-]{3,20}$/.test(nome))return dizer("Usuário: de 3 a 20 letras ou números, sem espaço nem acento.");
    if(senha.length<6)return dizer("A senha precisa de pelo menos 6 caracteres.");
    if(criando&&senha!==$("#repete").value)return dizer("As senhas não são iguais.");
  }
  ocupado=botao.disabled=true;
  const novo=!user&&criando;
  try{
    if(!user)user=(await(novo?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,nome+DOMINIO,senha)).user;
    const ficha=await getDoc(doc(db,"autorizados",nomeDe(user)));
    if(!ficha.exists()){
      // quem não está na lista não fica ocupando o nome
      if(novo)await deleteUser(user);else await signOut(auth);
      return dizer("Esse usuário não está na lista da Ordem.");
    }
    parar.forEach(f=>f());parar=[];
    S.eu=ficha.data().slot;$("#eu").value=S.eu;
    await ouvir();limpar();criando=false;preencher();rito();
  }catch(x){
    console.warn(x);
    dizer(MENSAGENS[x.code]||`Não consegui entrar (${x.code||x.message}).`);
  }finally{ocupado=botao.disabled=false;formulario()}
};
$("#sair").onclick=async()=>{await signOut(auth);esquecer();$("#erro").textContent="";limpar();tela(true)};
onAuthStateChanged(auth,u=>{if(!u&&dentro){esquecer();tela(true)}if(!ocupado){botao.disabled=false;formulario()}});

gravar=async(tipo,a,b)=>{
  const k=String(S.eu);
  if(tipo==="presenca")return setDoc(doc(db,"presencas",a),{[k]:b??deleteField()},{merge:true});
  if(tipo==="voto")return updateDoc(doc(db,"enquetes",a),{[`v.${k}`]:b});
  if(tipo==="gol")return setDoc(doc(db,"gols",a),{[k]:b},{merge:true});
  if(tipo==="lideres")return setDoc(doc(db,"publico","lideres"),{mes:a,slots:b});
  if(tipo==="role")return addDoc(collection(db,"roles"),a);
  if(tipo==="enquete")return addDoc(collection(db,"enquetes"),{...a,criada:Date.now()});
  if(tipo==="perfil"){const d={};for(const c of ["nome","pos","desc","insta","zap","foto"])if(b[c]!==undefined)d[c]=b[c];return setDoc(doc(db,"membros",String(a)),d)}
};

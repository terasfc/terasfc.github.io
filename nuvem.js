import {initializeApp} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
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

const botao=$("#google");botao.disabled=false;
$("#login").onsubmit=async e=>{
  e.preventDefault();$("#erro").textContent="";botao.disabled=true;
  try{
    const user=auth.currentUser||(await signInWithPopup(auth,new GoogleAuthProvider())).user;
    const eu=await getDoc(doc(db,"autorizados",user.email));
    if(!eu.exists()){await signOut(auth);$("#erro").textContent="Esse e-mail não é da Ordem.";return}
    parar.forEach(f=>f());parar=[];
    S.eu=eu.data().slot;$("#eu").value=S.eu;
    await ouvir();preencher();rito();
  }catch(x){
    console.warn(x);
    $("#erro").textContent=x.code==="auth/popup-closed-by-user"?"Login cancelado.":`Não consegui entrar (${x.code||x.message}).`;
  }finally{botao.disabled=false}
};
$("#sair").onclick=async()=>{await signOut(auth);esquecer();$("#erro").textContent="";tela(true)};
onAuthStateChanged(auth,u=>{if(!u&&dentro){esquecer();tela(true)}});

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

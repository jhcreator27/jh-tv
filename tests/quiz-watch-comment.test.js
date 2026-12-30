/* Exercise the actual watch-page functions, only mocked network/form state. No external traffic. */
const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const src=fs.readFileSync(path.resolve(__dirname,"../js/main/03-ondemand.js"),"utf8");
const quizSrc=fs.readFileSync(path.resolve(__dirname,"../js/main/01-informazione.js"),"utf8");
const comments=src.slice(src.indexOf("function wpMine()"),src.indexOf('(()=>{const f=document.getElementById("wcf")'));
const quiz=quizSrc.slice(0,quizSrc.indexOf("/* Redazione JH NEWS"));
let now=100000;const day={id:"qz_20261229",availableAt:200000,cutoffAt:300000},newday={id:"qz_20261230",availableAt:200000,cutoffAt:400000};
const nodes={};function node(id){return nodes[id]??={hidden:false,disabled:false,textContent:"",innerHTML:"",value:id==="wcnome"?"TestNick":"",lastChild:{textContent:""},style:{},addEventListener(){},focus(){},scrollIntoView(){},classList:{add(){}}}}
const jsdate=class extends Date{static now(){return now}};
const local={},sent=[];
const ctx=vm.createContext({Date:jsdate,URL,URLSearchParams,console,window:{},document:{getElementById:node,querySelectorAll:()=>[],addEventListener(){}},setInterval(){},localStorage:{setItem(){}},fetch:async(url,o)=>{sent.push({url,params:o.body});return{ok:true}},wpLS:(k,f)=>local[k]||f,wpSet:(k,v)=>local[k]=v,COMM:{form:"MOCK_FORM",nome:"nick",tipo:"type",msg:"msg",ok:""},COMM_OK:"",BAD:/impossibleword/i,LINKY:/https?:|@/,PHONE:/\d{10}/,cnorm:t=>String(t||"").toLowerCase(),avCol:()=>"#000",esc:t=>String(t??""),cWhen:()=>"oggi",CPOSTS:[{vid:day.id,nome:"Other",msg:"APPROVED_QUIZ_ANSWER",d:2100}],WP:{vid:day.id,it:{quiz:day}}});
vm.runInContext(quiz+"\nJHQuiz.available=(t=Date.now())=>t>=200000?["+JSON.stringify(day)+","+JSON.stringify(newday)+"]:[];\n"+comments+"\nthis.test={wpPost,wpFormState,wpComments,wpQuizAvailable,wpQuizStateTick}",ctx);
const api=ctx.test,ans=Array.from({length:18},(_,i)=>(i+1)+"A").join(", ");
(async()=>{
api.wpComments();assert.equal(node("wcom").hidden,true);assert.equal(node("wquiz-cta").hidden,true);assert.equal(node("wcsend").disabled,true);
assert.equal(await api.wpPost(ans,"",node("note")),false);assert.equal(sent.length,0);
now=200000;api.wpQuizStateTick();assert.equal(node("wcom").hidden,false);assert.equal(node("wquiz-cta").hidden,false);assert.equal(node("wcsend").disabled,false);assert(!node("wcl").innerHTML.includes("APPROVED_QUIZ_ANSWER"));
assert.equal(await api.wpPost("1A, 2B","",node("note")),false);assert.equal(sent.length,0);
assert.equal(await api.wpPost(ans,"",node("note")),true);assert.equal(sent.length,1);assert.equal(sent[0].params.get("msg"),"[Video "+day.id+"] "+ans);
assert.equal(await api.wpPost(ans,"",node("note")),false);assert.equal(sent.length,1);
now=300000;api.wpQuizStateTick();assert.equal(node("wcsend").disabled,true);assert.equal(node("wctx").disabled,true);assert(node("wcl").innerHTML.includes("APPROVED_QUIZ_ANSWER"));assert(!node("wcl").innerHTML.includes("data-wrep"));
assert.equal(await api.wpPost(ans,"",node("note")),false);assert.equal(sent.length,1);
now=310000;ctx.WP.vid=newday.id;ctx.WP.it.quiz=newday;
let verified=0;ctx.window.JHQuizLive={submitAnswer:async(q,nick,text)=>{verified++;assert.equal(q.id,newday.id);assert.equal(text,ans);throw new Error("Conferma non ricevuta")}};
assert.equal(await api.wpPost(ans,"",node("note")),false);assert.equal(sent.length,1);assert.equal(verified,1);
ctx.window.JHQuizLive.submitAnswer=async(q,nick,text)=>{verified++;return true};
assert.equal(await api.wpPost(ans,"",node("note")),true);assert.equal(sent.length,1);assert.equal(verified,2);
console.log("OK quiz watch mock: embargo, CTA, 18 responses, episode ID, no public comments until cutoff, closed form, no duplicate posts or reply controls");
})().catch(err=>{console.error(err);process.exitCode=1});

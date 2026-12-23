// ToolMitra core: theme, language, search, favourites, share. No tracking, no eval.
(function(){
"use strict";
var $=function(s){return document.querySelector(s)};
var theme=localStorage.getItem("tm-theme")||"light";
document.documentElement.setAttribute("data-theme",theme);
var lang=localStorage.getItem("tm-lang")||"en";
function applyLang(){
 document.querySelectorAll("[data-hi]").forEach(function(el){
   if(!el.dataset.en) el.dataset.en=el.textContent;
   el.textContent = lang==="hi" ? el.dataset.hi : el.dataset.en;
 });
 var b=$("#langBtn"); if(b) b.textContent = lang==="hi" ? "English" : "हिंदी";
}
document.addEventListener("DOMContentLoaded",function(){
 applyLang();
 var tb=$("#themeBtn"); if(tb) tb.onclick=function(){theme=theme==="dark"?"light":"dark";document.documentElement.setAttribute("data-theme",theme);localStorage.setItem("tm-theme",theme);};
 var lb=$("#langBtn"); if(lb) lb.onclick=function(){lang=lang==="hi"?"en":"hi";localStorage.setItem("tm-lang",lang);applyLang();};
 // search + category filter (homepage)
 var search=$("#toolSearch"), cards=document.querySelectorAll(".tool-card");
 function filter(){
   var q=(search?search.value:"").toLowerCase(), cat=document.querySelector(".chip.active");
   var c=cat?cat.dataset.cat:"all";
   cards.forEach(function(card){
     var ok=(c==="all"||card.dataset.cat===c) && card.textContent.toLowerCase().indexOf(q)>-1;
     card.style.display=ok?"":"none";
   });
 }
 if(search) search.addEventListener("input",filter);
 document.querySelectorAll(".chip").forEach(function(ch){ch.onclick=function(){
   document.querySelectorAll(".chip").forEach(function(x){x.classList.remove("active")});
   ch.classList.add("active");filter();
 };});
 // favourites
 var favs=[]; try{favs=JSON.parse(localStorage.getItem("tm-favs")||"[]")}catch(e){favs=[]}
 document.querySelectorAll(".fav").forEach(function(b){
   var slug=b.dataset.slug;
   b.textContent=favs.indexOf(slug)>-1?"★":"☆";
   b.onclick=function(ev){ev.preventDefault();
     var i=favs.indexOf(slug);
     if(i>-1)favs.splice(i,1); else favs.push(slug);
     localStorage.setItem("tm-favs",JSON.stringify(favs));
     b.textContent=favs.indexOf(slug)>-1?"★":"☆";
   };
 });
 // recent tools
 var slug=document.body.dataset.tool;
 if(slug){var rec=[];try{rec=JSON.parse(localStorage.getItem("tm-recent")||"[]")}catch(e){}
   rec=rec.filter(function(x){return x!==slug});rec.unshift(slug);
   localStorage.setItem("tm-recent",JSON.stringify(rec.slice(0,8)));}
 // WhatsApp share
 var sh=$("#waShare");
 if(sh) sh.href="https://wa.me/?text="+encodeURIComponent(document.title+" - "+location.href);
 if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js").catch(function(){});}
});
window.TM={lang:function(){return lang},
 msg:function(en,hi){return lang==="hi"?hi:en},
 esc:function(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})},
 fmt:function(n){return Number(n).toLocaleString("en-IN",{maximumFractionDigits:2})},
 download:function(blob,name){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);}
};
})();

// ToolMitra core: theme, language, search, favourites, share. No tracking, no eval.
(function(){
"use strict";
/* ===== AdSense config =====
   Adarsh: AdSense approval ke baad yahan apna publisher ID daalein, jaise "ca-pub-1234567890123456".
   Khaali ("") = sirf placeholder box dikhega, koi real ad nahi chalega.
   Test dekhne ke liye URL me ?testads=1 lagayein — placeholder "Test Ad" box dikhega.
   Apne ads par khud kabhi click na karein — account band ho sakta hai. */
var ADSENSE_CLIENT = "";
var ADSENSE_SLOT = ""; /* optional: ad unit slot ID, khaali = auto format */
var TEST_ADS = /[?&]testads=1/.test(location.search);
function initAds(){
  var slots=document.querySelectorAll(".ad-slot");
  if(!slots.length) return;
  if(TEST_ADS || !ADSENSE_CLIENT){
    slots.forEach(function(el){
      el.innerHTML = TEST_ADS
        ? "<b>Test Ad</b><br><small>Ye sirf test placeholder hai — real ad nahi hai, earning nahi hogi.</small>"
        : "Advertisement<br><small>AdSense approval ke baad yahan real ads dikhenge.</small>";
    });
    return;
  }
  var sc=document.createElement("script");
  sc.async=true;
  sc.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+encodeURIComponent(ADSENSE_CLIENT);
  sc.crossOrigin="anonymous";
  document.head.appendChild(sc);
  slots.forEach(function(el){
    var slot=el.getAttribute("data-ad-slot")||ADSENSE_SLOT;
    el.innerHTML='<ins class="adsbygoogle" style="display:block" data-ad-client="'+ADSENSE_CLIENT+'"'
      +(slot?' data-ad-slot="'+slot+'"':"")
      +' data-ad-format="auto" data-full-width-responsive="true"></ins>';
    try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){}
  });
}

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
 // recent tools: [{slug,ts}] in localStorage (sirf is browser me, server par nahi)
 var slug=document.body.dataset.tool;
 function loadRecent(){
   var rec=[];try{rec=JSON.parse(localStorage.getItem("tm-recent")||"[]")}catch(e){}
   return rec.map(function(x){return typeof x==="string"?{slug:x,ts:0}:x}).filter(function(x){return x&&x.slug});
 }
 if(slug){
   var rec=loadRecent().filter(function(x){return x.slug!==slug});
   rec.unshift({slug:slug,ts:Date.now()});
   localStorage.setItem("tm-recent",JSON.stringify(rec.slice(0,12)));
   var usage={};try{usage=JSON.parse(localStorage.getItem("tm-usage")||"{}")}catch(e){}
   usage[slug]=(usage[slug]||0)+1;
   localStorage.setItem("tm-usage",JSON.stringify(usage));
 }
 // homepage: Recently Used + Recommended For You
 (function(){
   var catalog=window.TM_CATALOG||[];
   if(!catalog.length) return;
   var bySlug={};catalog.forEach(function(t){bySlug[t.slug]=t});
   function card(t){
     var a=document.createElement("a");
     a.className="card";a.href="tools/"+t.slug+"/";
     a.innerHTML='<div class="icon"></div><span class="badge"></span><h3></h3><p></p>';
     a.querySelector(".icon").textContent=t.icon;
     a.querySelector(".badge").textContent=t.cat;
     a.querySelector("h3").textContent=t.title;
     a.querySelector("p").textContent=t.desc;
     return a;
   }
   var recent=loadRecent().filter(function(x){return bySlug[x.slug]});
   var recentSec=document.querySelector("#recentSection"),recentGrid=document.querySelector("#recentGrid");
   if(recentSec&&recentGrid&&recent.length){
     recentSec.hidden=false;
     recent.slice(0,8).forEach(function(x){recentGrid.appendChild(card(bySlug[x.slug]))});
   }
   var recoGrid=document.querySelector("#recoGrid");
   if(recoGrid){
     var used={};recent.forEach(function(x){used[x.slug]=1});
     var usage2={};try{usage2=JSON.parse(localStorage.getItem("tm-usage")||"{}")}catch(e){}
     var catScore={};
     recent.forEach(function(x,i){
       var c=bySlug[x.slug].cat;
       catScore[c]=(catScore[c]||0)+(recent.length-i)+(usage2[x.slug]||0)*2;
     });
     var scored=catalog.filter(function(t){return !used[t.slug]})
       .map(function(t){return {t:t,score:catScore[t.cat]||0}})
       .sort(function(a,b){return b.score-a.score});
     var popular=["gst-calculator","image-compressor","emi-calculator","pdf-to-word-converter","ssc-photo-and-signature-resizer","upi-qr-code-generator","income-tax-calculator-india","qr-code-generator"];
     var picks=[];
     if(recent.length){ picks=scored.slice(0,8).map(function(x){return x.t}); }
     else{ picks=popular.map(function(s){return bySlug[s]}).filter(Boolean); }
     picks.forEach(function(t){recoGrid.appendChild(card(t))});
   }
 })();
 initAds();
 // WhatsApp share
 var sh=$("#waShare");
 if(sh) sh.href="https://wa.me/?text="+encodeURIComponent(document.title+" - "+location.href);
 if("serviceWorker" in navigator){navigator.serviceWorker.register((document.body.dataset.tool?"../../":"")+"sw.js").catch(function(){});}
});
window.TM={lang:function(){return lang},
 msg:function(en,hi){return lang==="hi"?hi:en},
 esc:function(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})},
 fmt:function(n){return Number(n).toLocaleString("en-IN",{maximumFractionDigits:2})},
 download:function(blob,name){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);}
};
})();

// AllFreeTools core: theme, language, 3-panel filtering, favourites, recent. No tracking, no eval.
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
var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var theme=localStorage.getItem("tm-theme")||"light";
document.documentElement.setAttribute("data-theme",theme);
var lang=localStorage.getItem("tm-lang")||"en";

function updateThemeBtn(){
  var tb=$("#themeBtn");
  if(!tb) return;
  tb.textContent = theme==="dark" ? "☀️" : "🌙";
  tb.setAttribute("aria-label", theme==="dark" ? "Light mode" : "Dark mode");
  tb.title = theme==="dark" ? "Light mode" : "Dark mode";
}
function applyLang(){
  $$("[data-hi]").forEach(function(el){
    if(!el.dataset.en) el.dataset.en=el.textContent;
    el.textContent = lang==="hi" ? el.dataset.hi : el.dataset.en;
  });
  var b=$("#langBtn"); if(b) b.textContent = lang==="hi" ? "English" : "हिंदी";
  var s=$("#toolSearch");
  if(s){
    if(!s.dataset.phEn) s.dataset.phEn = s.getAttribute("placeholder")||"";
    var phHi = s.getAttribute("data-ph-hi");
    if(phHi) s.setAttribute("placeholder", lang==="hi" ? phHi : s.dataset.phEn);
  }
}

document.addEventListener("DOMContentLoaded",function(){
  applyLang();
  updateThemeBtn();

  var tb=$("#themeBtn");
  if(tb) tb.onclick=function(){
    theme=theme==="dark"?"light":"dark";
    document.documentElement.setAttribute("data-theme",theme);
    localStorage.setItem("tm-theme",theme);
    updateThemeBtn();
  };

  // Optional right panel hide/show on desktop
  var rightHideBtn=$("#hideRightBtn"), rightShowBtn=$("#showRightBtn");
  function applyRightState(){
    var hidden = localStorage.getItem("tm-right-hidden")==="1";
    document.body.classList.toggle("right-collapsed", hidden);
  }
  if(rightHideBtn || rightShowBtn){
    applyRightState();
    if(rightHideBtn) rightHideBtn.onclick=function(){
      localStorage.setItem("tm-right-hidden","1");
      applyRightState();
    };
    if(rightShowBtn) rightShowBtn.onclick=function(){
      localStorage.setItem("tm-right-hidden","0");
      applyRightState();
    };
  }

  // Favourites
  var favs=[];
  try{favs=JSON.parse(localStorage.getItem("tm-favs")||"[]")}catch(e){favs=[]}
  if(!Array.isArray(favs)) favs=[];
  function saveFavs(){
    try{localStorage.setItem("tm-favs",JSON.stringify(favs))}catch(e){}
  }
  function syncFavButtons(){
    $$(".fav").forEach(function(b){
      var isFav = favs.indexOf(b.dataset.slug)>-1;
      b.textContent = isFav ? "★" : "☆";
      b.classList.toggle("is-fav", isFav);
      b.setAttribute("aria-pressed", isFav ? "true" : "false");
    });
    $$("[data-fav-count]").forEach(function(el){
      el.textContent = favs.length;
    });
  }
  syncFavButtons();

  // Recent tools: [{slug,ts}] in localStorage (sirf is browser me, server par nahi)
  var slug=document.body.dataset.tool;
  function loadRecent(){
    var rec=[];try{rec=JSON.parse(localStorage.getItem("tm-recent")||"[]")}catch(e){}
    if(!Array.isArray(rec)) return [];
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

  // Homepage filtering + sections
  var search=$("#toolSearch");
  var searchBar=$(".searchbar");
  var searchClear=$("#searchClearBtn");
  var cards=$$(".tool-card");
  var activeCat="all";

  var recentSec=$("#recentSection");
  var recentGrid=$("#recentGrid");
  var recentToggle=$("#recentToggleBtn");
  var recentClear=$("#recentClearBtn");
  var recoSec=$("#recoSection");
  var recoGrid=$("#recoGrid");
  var statusCount=$("#resultCount");
  var statusCatTag=$("#activeCatTag");
  var statusQueryTag=$("#activeQueryTag");
  var statusTip=$("#statusTip");
  var clearFilterBtn=$("#clearFilterBtn");
  var emptyState=$("#emptyState");
  var emptyTitle=$("#emptyTitle");
  var emptyDesc=$("#emptyDesc");
  var emptyClearBtn=$("#emptyClearBtn");
  var allToolsHeading=$("#allToolsHeading");
  var allToolsCount=$("#allToolsCount");

  var catalog=window.TM_CATALOG||[];
  var bySlug={};
  catalog.forEach(function(t){bySlug[t.slug]=t});

  function makeMiniCard(t){
    var a=document.createElement("a");
    a.className="card mini-card";
    a.href="tools/"+t.slug+"/";
    a.setAttribute("data-cat", t.cat);
    a.innerHTML='<div class="card-top"><div class="icon"></div><span class="badge"></span></div><h3></h3><p></p>';
    a.querySelector(".icon").textContent=t.icon;
    a.querySelector(".badge").textContent=t.cat;
    a.querySelector("h3").textContent=t.title;
    a.querySelector("p").textContent=t.desc;
    return a;
  }

  var recentItems=[];
  function renderRecent(){
    recentItems = loadRecent().filter(function(x){return bySlug[x.slug]}).slice(0,6);
    if(!recentGrid) return;
    recentGrid.innerHTML="";
    recentItems.forEach(function(x){recentGrid.appendChild(makeMiniCard(bySlug[x.slug]))});
    applyRecentCollapsed();
  }
  function applyRecentCollapsed(){
    if(!recentGrid || !recentToggle) return;
    var collapsed = localStorage.getItem("tm-recent-collapsed")==="1";
    recentGrid.hidden = collapsed;
    recentToggle.textContent = collapsed
      ? (lang==="hi" ? "दिखाएँ" : "Expand")
      : (lang==="hi" ? "छुपाएँ" : "Collapse");
    recentToggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
  }
  function renderRecommended(){
    if(!recoGrid || !catalog.length) return;
    recoGrid.innerHTML="";
    var used={};
    loadRecent().forEach(function(x){if(bySlug[x.slug]) used[x.slug]=1});
    var usage2={};try{usage2=JSON.parse(localStorage.getItem("tm-usage")||"{}")}catch(e){}
    var catScore={};
    var rec=loadRecent().filter(function(x){return bySlug[x.slug]});
    rec.forEach(function(x,i){
      var c=bySlug[x.slug].cat;
      catScore[c]=(catScore[c]||0)+(rec.length-i)+(usage2[x.slug]||0)*2;
    });
    var scored=catalog.filter(function(t){return !used[t.slug]})
      .map(function(t){return {t:t,score:catScore[t.cat]||0}})
      .sort(function(a,b){return b.score-a.score});
    var popular=["gst-calculator","image-compressor","emi-calculator","pdf-to-word-converter","ssc-photo-and-signature-resizer","upi-qr-code-generator"];
    var picks = rec.length
      ? scored.slice(0,6).map(function(x){return x.t})
      : popular.map(function(s){return bySlug[s]}).filter(Boolean);
    picks.forEach(function(t){recoGrid.appendChild(makeMiniCard(t))});
  }

  function syncCategoryButtons(){
    $$("[data-cat-btn]").forEach(function(btn){
      var isAct = btn.getAttribute("data-cat-btn")===activeCat;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
    });
  }

  function applyFilter(scrollToTop){
    if(!cards.length) return;
    var rawQ = search ? search.value : "";
    var q = rawQ.trim().toLowerCase();
    var isFiltered = (activeCat!=="all") || (q.length>0);

    if(searchBar) searchBar.classList.toggle("has-value", rawQ.length>0);

    var shown=0;
    cards.forEach(function(card){
      var c = card.dataset.cat || "";
      var fb = card.querySelector(".fav");
      var cardSlug = fb ? fb.dataset.slug : "";
      var catOk = activeCat==="all"
        || (activeCat==="fav" ? favs.indexOf(cardSlug)>-1 : c===activeCat);
      var text = (card.dataset.search || (card.textContent+" "+cardSlug)).toLowerCase();
      var qOk = !q || text.indexOf(q)>-1;
      var ok = catOk && qOk;
      card.hidden = !ok;
      if(ok) shown++;
    });

    // Strict rule: Recent & Recommended ONLY show when All category AND empty search
    if(recentSec) recentSec.hidden = isFiltered || recentItems.length===0;
    if(recoSec) recoSec.hidden = isFiltered || !recoGrid || !recoGrid.children.length;

    // Result count & tags
    if(statusCount){
      if(lang==="hi"){
        statusCount.textContent = isFiltered
          ? shown + " टूल मिले"
          : "कुल " + shown + " फ़्री टूल";
      } else {
        statusCount.textContent = isFiltered
          ? shown + (shown===1 ? " tool mila" : " tools mile")
          : "All " + shown + " free tools";
      }
    }
    if(statusCatTag){
      if(activeCat!=="all"){
        statusCatTag.hidden=false;
        statusCatTag.textContent = activeCat==="fav"
          ? (lang==="hi" ? "पसंदीदा" : "Favourites")
          : activeCat;
      } else {
        statusCatTag.hidden=true;
      }
    }
    if(statusQueryTag){
      if(q){
        statusQueryTag.hidden=false;
        statusQueryTag.textContent = '“'+rawQ.trim()+'”';
      } else {
        statusQueryTag.hidden=true;
      }
    }
    if(clearFilterBtn) clearFilterBtn.hidden = !isFiltered;
    if(statusTip) statusTip.hidden = isFiltered;

    if(allToolsHeading){
      if(activeCat==="fav") allToolsHeading.textContent = lang==="hi" ? "⭐ पसंदीदा टूल" : "⭐ Favourites";
      else if(activeCat!=="all") allToolsHeading.textContent = activeCat + (lang==="hi" ? " टूल" : " Tools");
      else if(q) allToolsHeading.textContent = lang==="hi" ? "खोज परिणाम" : "Search Results";
      else allToolsHeading.textContent = lang==="hi" ? "🧰 सभी टूल" : "🧰 All Tools";
    }
    if(allToolsCount) allToolsCount.textContent = shown;

    if(emptyState){
      emptyState.hidden = shown>0;
      if(shown===0 && emptyTitle && emptyDesc){
        if(activeCat==="fav" && favs.length===0){
          emptyTitle.textContent = lang==="hi" ? "अभी कोई पसंदीदा टूल नहीं है" : "Abhi koi favourite tool nahi hai";
          emptyDesc.textContent = lang==="hi" ? "किसी भी टूल कार्ड पर ☆ दबाकर सेव करें।" : "Kisi bhi tool card par ☆ dabakar yahan save karein.";
        } else {
          emptyTitle.textContent = lang==="hi" ? "कोई matching टूल नहीं मिला" : "Koi matching tool nahi mila";
          emptyDesc.textContent = lang==="hi" ? "दूसरा शब्द खोजें या फ़िल्टर साफ़ करें।" : "Doosra keyword try karein ya filter saaf karke saare tools dekhein.";
        }
      }
    }

    if(scrollToTop){
      var statusEl = $("#filterStatusBar");
      if(statusEl){
        var rect = statusEl.getBoundingClientRect();
        if(rect.top < 0 || rect.top > window.innerHeight * 0.6){
          statusEl.scrollIntoView({behavior:"smooth",block:"start"});
        }
      }
    }
  }

  function resetFilters(){
    activeCat="all";
    if(search) search.value="";
    syncCategoryButtons();
    applyFilter(false);
  }

  // Bind favourite click on all cards
  $$(".fav").forEach(function(b){
    b.onclick=function(ev){
      ev.preventDefault();
      ev.stopPropagation();
      var s=b.dataset.slug;
      var i=favs.indexOf(s);
      if(i>-1) favs.splice(i,1); else favs.push(s);
      saveFavs();
      syncFavButtons();
      if(activeCat==="fav") applyFilter(false);
    };
  });

  // Bind category buttons (both left sidebar and mobile chips)
  $$("[data-cat-btn]").forEach(function(btn){
    btn.addEventListener("click",function(){
      activeCat = btn.getAttribute("data-cat-btn") || "all";
      syncCategoryButtons();
      applyFilter(true);
      // Scroll active mobile chip into view
      var mobileChip = document.querySelector('.mobile-chips [data-cat-btn="'+activeCat+'"]');
      if(mobileChip && mobileChip.scrollIntoView){
        try{mobileChip.scrollIntoView({behavior:"smooth",inline:"center",block:"nearest"})}catch(e){}
      }
    });
  });

  if(search){
    search.addEventListener("input",function(){applyFilter(false)});
    search.addEventListener("keydown",function(ev){
      if(ev.key==="Escape" && search.value){
        search.value="";
        applyFilter(false);
      }
    });
  }
  if(searchClear) searchClear.addEventListener("click",function(){
    if(search){search.value="";search.focus();}
    applyFilter(false);
  });
  if(clearFilterBtn) clearFilterBtn.addEventListener("click",resetFilters);
  if(emptyClearBtn) emptyClearBtn.addEventListener("click",resetFilters);

  // Recent collapse + clear controls
  if(recentToggle) recentToggle.addEventListener("click",function(){
    var collapsed = localStorage.getItem("tm-recent-collapsed")==="1";
    localStorage.setItem("tm-recent-collapsed", collapsed ? "0" : "1");
    applyRecentCollapsed();
  });
  if(recentClear) recentClear.addEventListener("click",function(){
    localStorage.removeItem("tm-recent");
    renderRecent();
    renderRecommended();
    applyFilter(false);
  });

  // Keyboard shortcut: "/" focuses search
  document.addEventListener("keydown",function(ev){
    if(ev.key==="/" && search && !ev.ctrlKey && !ev.metaKey && !ev.altKey){
      var tag=(document.activeElement&&document.activeElement.tagName)||"";
      if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT") return;
      ev.preventDefault();
      search.focus();
    }
  });

  // Language toggle re-renders dynamic labels cleanly
  var lb=$("#langBtn");
  if(lb) lb.onclick=function(){
    lang=lang==="hi"?"en":"hi";
    localStorage.setItem("tm-lang",lang);
    applyLang();
    applyRecentCollapsed();
    applyFilter(false);
  };

  // Init homepage dynamic sections
  if(catalog.length && (recentGrid || recoGrid)){
    renderRecent();
    renderRecommended();
  }
  if(cards.length){
    try{
      var qp=new URLSearchParams(location.search).get("q");
      if(qp && search){search.value=qp;}
    }catch(e){}
    syncCategoryButtons();
    applyFilter(false);
  }

  initAds();

  // WhatsApp share
  var sh=$("#waShare");
  if(sh) sh.href="https://wa.me/?text="+encodeURIComponent(document.title+" - "+location.href);
  if("serviceWorker" in navigator){
    navigator.serviceWorker.register((document.body.dataset.tool?"../../":"")+"sw.js").catch(function(){});
  }
});

window.TM={
  lang:function(){return lang},
  msg:function(en,hi){return lang==="hi"?hi:en},
  esc:function(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})},
  fmt:function(n){return Number(n).toLocaleString("en-IN",{maximumFractionDigits:2})},
  download:function(blob,name){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);}
};
})();

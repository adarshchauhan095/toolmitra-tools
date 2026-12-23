// ToolMitra tool logic. All processing in browser; files never uploaded.
(function(){
"use strict";
function $(id){return document.getElementById(id)}
function val(id){var e=$(id);return e?e.value:""}
function num(id){return parseFloat(val(id))||0}
function out(html){var r=$("result");if(r)r.innerHTML=html}
function err(en,hi){out('<span class="error">⚠ '+TM.esc(TM.msg(en,hi))+"</span>")}
function need(cond,en,hi){if(!cond){err(en,hi);return false}return true}
function checkFile(f,types,maxMB){
 if(!f){err("Please choose a file first.","Pehle file chunein.");return false}
 if(types && types.indexOf(f.type)===-1 && !types.some(function(t){return f.name.toLowerCase().endsWith(t)})){
   err("Wrong file type: "+f.name,"Galat file type hai: "+f.name);return false}
 if(f.size>maxMB*1024*1024){err("File too large. Free limit "+maxMB+" MB.","File bahut badi hai. Free limit "+maxMB+" MB hai.");return false}
 return true;
}
function loadScript(src){return new Promise(function(res,rej){
 var s=document.createElement("script");s.src=src;s.onload=res;s.onerror=function(){rej(new Error("Library load failed. Check internet."))};
 document.head.appendChild(s);});}
var PDFLIB="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js";
var PDFJS="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
var QRJS="https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js";

var tools={};
/* ---------- Calculators ---------- */
tools["gst-calculator"]=function(){
 var amt=num("amount"),rate=num("rate"),type=val("type");
 if(!need(amt>0,"Enter amount.","Amount daalein."))return;
 var base,gst,total;
 if(type==="add"){base=amt;gst=amt*rate/100;total=amt+gst}
 else{total=amt;base=amt*100/(100+rate);gst=total-base}
 out("<b>Base amount:</b> ₹"+TM.fmt(base)+"<br><b>CGST ("+(rate/2)+"%):</b> ₹"+TM.fmt(gst/2)+
 "<br><b>SGST ("+(rate/2)+"%):</b> ₹"+TM.fmt(gst/2)+"<br><b>Total GST:</b> ₹"+TM.fmt(gst)+
 "<br><b>Total amount:</b> ₹"+TM.fmt(total));
};
tools["emi-calculator"]=function(){
 var P=num("amount"),r=num("rate")/1200,n=num("years")*12;
 if(!need(P>0&&n>0,"Enter loan amount and tenure.","Loan amount aur samay daalein."))return;
 var emi=r===0?P/n:P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);
 out("<b>Monthly EMI:</b> ₹"+TM.fmt(emi)+"<br><b>Total interest:</b> ₹"+TM.fmt(emi*n-P)+
 "<br><b>Total payable:</b> ₹"+TM.fmt(emi*n));
};
tools["sip-calculator"]=function(){
 var m=num("amount"),r=num("rate")/1200,n=num("years")*12;
 if(!need(m>0&&n>0,"Enter monthly SIP and years.","Monthly SIP aur saal daalein."))return;
 var fv=r===0?m*n:m*((Math.pow(1+r,n)-1)/r)*(1+r);
 out("<b>Invested:</b> ₹"+TM.fmt(m*n)+"<br><b>Estimated returns:</b> ₹"+TM.fmt(fv-m*n)+
 "<br><b>Maturity value:</b> ₹"+TM.fmt(fv)+"<br><small>Estimate only, market risk applies.</small>");
};
tools["fd-calculator"]=function(){
 var P=num("amount"),r=num("rate")/100,n=num("years");
 if(!need(P>0&&n>0,"Enter amount and years.","Amount aur saal daalein."))return;
 var a=P*Math.pow(1+r/4,4*n);
 out("<b>Maturity amount:</b> ₹"+TM.fmt(a)+"<br><b>Interest earned:</b> ₹"+TM.fmt(a-P));
};
tools["income-tax-calculator-india"]=function(){
 var inc=num("amount"),regime=val("type");
 if(!need(inc>0,"Enter annual income.","Saal ki income daalein."))return;
 var taxable=Math.max(0,inc-(regime==="new"?75000:50000));
 var slabs=regime==="new"?[[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[Infinity,.30]]
 :[[250000,0],[500000,.05],[1000000,.20],[Infinity,.30]];
 var tax=0,prev=0;
 for(var i=0;i<slabs.length;i++){var lim=slabs[i][0],rt=slabs[i][1];
   if(taxable>prev)tax+=(Math.min(taxable,lim)-prev)*rt; prev=lim;}
 if(regime==="new"&&taxable<=1200000)tax=0; // rebate 87A new regime
 if(regime==="old"&&taxable<=500000)tax=0;
 var total=tax*1.04;
 out("<b>Taxable income:</b> ₹"+TM.fmt(taxable)+"<br><b>Income tax:</b> ₹"+TM.fmt(tax)+
 "<br><b>With 4% cess:</b> ₹"+TM.fmt(total)+"<br><small>FY 2025-26 slabs, estimate only. CA se confirm karein.</small>");
};
tools["percentage-calculator"]=function(){
 var a=num("amount"),b=num("rate");
 if(!need(b!==0,"Second number cannot be zero.","Dusra number zero nahi ho sakta."))return;
 out("<b>"+TM.fmt(a)+" is "+TM.fmt(a/b*100)+"% of "+TM.fmt(b)+"</b><br>"+TM.fmt(b)+"% of "+TM.fmt(a)+" = "+TM.fmt(a*b/100));
};
tools["age-calculator"]=function(){
 var d=new Date(val("dob")); if(!need(!isNaN(d),"Choose date of birth.","Janm tithi chunein."))return;
 var now=new Date(),y=now.getFullYear()-d.getFullYear(),m=now.getMonth()-d.getMonth(),day=now.getDate()-d.getDate();
 if(day<0){m--;day+=30} if(m<0){y--;m+=12}
 out("<b>Age:</b> "+y+" years, "+m+" months, "+day+" days<br><b>Total days:</b> "+TM.fmt(Math.floor((now-d)/864e5)));
};
tools["bmi-calculator"]=function(){
 var w=num("amount"),h=num("rate")/100;
 if(!need(w>0&&h>0,"Enter weight (kg) and height (cm).","Vajan (kg) aur height (cm) daalein."))return;
 var bmi=w/(h*h),cat=bmi<18.5?"Underweight":bmi<25?"Normal":bmi<30?"Overweight":"Obese";
 out("<b>BMI:</b> "+bmi.toFixed(1)+" — <b>"+cat+"</b>");
};
tools["cgpa-to-percentage"]=function(){
 var c=num("amount"); if(!need(c>0&&c<=10,"Enter CGPA between 0 and 10.","CGPA 0 se 10 ke beech daalein."))return;
 out("<b>Percentage:</b> "+TM.fmt(c*9.5)+"% <small>(CGPA × 9.5 formula)</small>");
};
tools["unit-converter-all"]=function(){
 var v=num("amount"),from=val("type");
 var map={"km-mi":0.621371,"mi-km":1.60934,"kg-lb":2.20462,"lb-kg":0.453592,"m-ft":3.28084,"ft-m":0.3048,"l-gal":0.264172,"acre-sqft":43560};
 if(from==="c-f"){out("<b>"+TM.fmt(v)+"°C = "+TM.fmt(v*9/5+32)+"°F</b>");return}
 if(from==="f-c"){out("<b>"+TM.fmt(v)+"°F = "+TM.fmt((v-32)*5/9)+"°C</b>");return}
 out("<b>Result: "+TM.fmt(v*(map[from]||1))+"</b>");
};
/* ---------- Text / developer ---------- */
tools["word-counter"]=function(){
 var t=val("text");
 out("<b>Words:</b> "+(t.trim()?t.trim().split(/\s+/).length:0)+"<br><b>Characters:</b> "+t.length+
 "<br><b>Characters (no spaces):</b> "+t.replace(/\s/g,"").length+"<br><b>Sentences:</b> "+(t.match(/[.!?]+/g)||[]).length+
 "<br><b>Reading time:</b> "+Math.max(1,Math.round((t.trim()?t.trim().split(/\s+/).length:0)/200))+" min");
};
tools["case-converter"]=function(){
 var t=val("text"),type=val("type"),r=t;
 if(type==="upper")r=t.toUpperCase(); else if(type==="lower")r=t.toLowerCase();
 else if(type==="title")r=t.toLowerCase().replace(/\b\w/g,function(c){return c.toUpperCase()});
 else if(type==="sentence")r=t.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g,function(c){return c.toUpperCase()});
 out(TM.esc(r));
};
tools["number-to-words"]=function(){
 var n=Math.floor(num("amount"));
 if(!need(n>=0,"Enter a number.","Number daalein."))return;
 var ones=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
 var tens=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
 function two(x){return x<20?ones[x]:tens[Math.floor(x/10)]+(x%10?" "+ones[x%10]:"")}
 function three(x){return (x>=100?ones[Math.floor(x/100)]+" Hundred"+(x%100?" ":""):"")+(x%100?two(x%100):"")}
 if(n===0){out("<b>Zero Rupees Only</b>");return}
 var parts=[],cr=Math.floor(n/1e7),lk=Math.floor(n%1e7/1e5),th=Math.floor(n%1e5/1e3),rest=n%1e3;
 if(cr)parts.push(three(cr)+" Crore"); if(lk)parts.push(two(lk)+" Lakh");
 if(th)parts.push(two(th)+" Thousand"); if(rest)parts.push(three(rest));
 out("<b>"+parts.join(" ")+" Rupees Only</b>");
};
tools["json-formatter"]=function(){
 try{var obj=JSON.parse(val("text"));out(TM.esc(JSON.stringify(obj,null,2)))}
 catch(e){err("Invalid JSON: "+e.message,"Galat JSON hai: "+e.message)}
};
tools["base64-encode-decode"]=function(){
 try{
  var t=val("text");
  var r=val("type")==="encode"?btoa(unescape(encodeURIComponent(t))):decodeURIComponent(escape(atob(t.trim())));
  out(TM.esc(r));
 }catch(e){err("Could not convert. Check input.","Convert nahi hua. Input check karein.")}
};
tools["password-generator"]=function(){
 var len=Math.min(64,Math.max(6,num("amount")||16));
 var chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%*?";
 var arr=new Uint32Array(len);crypto.getRandomValues(arr);
 var p="";for(var i=0;i<len;i++)p+=chars[arr[i]%chars.length];
 out("<b>"+TM.esc(p)+"</b><br><small>Copy karke safe jagah rakhein. Ye password kahin bheja nahi gaya.</small>");
};
tools["whatsapp-link-generator"]=function(){
 var phone=val("phone").replace(/\D/g,""),msg=encodeURIComponent(val("text"));
 if(phone.length===10)phone="91"+phone;
 if(!need(phone.length>=11,"Enter valid mobile number.","Sahi mobile number daalein."))return;
 var link="https://wa.me/"+phone+(msg?"?text="+msg:"");
 out('<b>Your link:</b><br><a href="'+link+'" target="_blank" rel="noopener">'+link+"</a>");
};
/* ---------- QR ---------- */
function makeQR(text,label){
 if(!need(text,"Enter text / details.","Details daalein."))return;
 out('<div id="qrbox" style="display:inline-block;background:#fff;padding:14px;border-radius:12px"></div><br><small>'+TM.esc(label||"")+"</small>");
 loadScript(QRJS).then(function(){
   new QRCode($("qrbox"),{text:text,width:240,height:240,correctLevel:QRCode.CorrectLevel.M});
 }).catch(function(e){err(e.message,e.message)});
}
tools["qr-code-generator"]=function(){makeQR(val("text").trim(),"Scan karke test kar lein")};
tools["upi-qr-code-generator"]=function(){
 var upi=val("phone").trim(),name=val("name").trim()||"Payment",amt=num("amount");
 if(!need(upi.indexOf("@")>0,"Enter UPI ID like name@okhdfcbank.","UPI ID daalein, jaise name@okhdfcbank."))return;
 var s="upi://pay?pa="+encodeURIComponent(upi)+"&pn="+encodeURIComponent(name)+(amt>0?"&am="+amt:"")+"&cu=INR";
 makeQR(s,"UPI: "+upi+(amt>0?" • ₹"+amt:""));
};
/* ---------- Image tools (canvas) ---------- */
function imgFromFile(f){return new Promise(function(res,rej){
 var url=URL.createObjectURL(f),img=new Image();
 img.onload=function(){res(img)};img.onerror=function(){rej(new Error("Image khul nahi payi"))};
 img.src=url;});}
function canvasBlob(canvas,type,q){return new Promise(function(res){canvas.toBlob(res,type,q)})}
function showDownload(blob,name){
 var url=URL.createObjectURL(blob);
 out('<span class="success">✓ Taiyaar hai!</span> Size: '+TM.fmt(blob.size/1024)+' KB<br><br>'+
 '<a class="btn" href="'+url+'" download="'+name+'">⬇ Download</a><br><img class="preview" src="'+url+'" alt="result">');
}
async function processImage(opts){
 var f=$("file").files[0];
 if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return;
 try{
  out("⏳ Processing…");
  var img=await imgFromFile(f);
  var w=opts.width||img.naturalWidth,h=opts.height||img.naturalHeight;
  if(opts.maxW&&w>opts.maxW){h=Math.round(h*opts.maxW/w);w=opts.maxW}
  if(opts.targetKB){ /* shrink until under target (exam photo/signature) */
    var q=0.9,blob=null,scale=1;
    for(var i=0;i<14;i++){
      var c=document.createElement("canvas");
      c.width=Math.max(50,Math.round(w*scale));c.height=Math.max(50,Math.round(h*scale));
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      blob=await canvasBlob(c,"image/jpeg",q);
      if(blob.size<=opts.targetKB*1024)break;
      if(q>0.35)q-=0.12; else scale*=0.85;
    }
    showDownload(blob,opts.name);return;
  }
  var c2=document.createElement("canvas");c2.width=w;c2.height=h;
  var ctx=c2.getContext("2d");
  if(opts.whiteBg){ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h)}
  ctx.drawImage(img,0,0,w,h);
  if(opts.passport){ /* 4x6 sheet with 8 copies */
    var sheet=document.createElement("canvas");sheet.width=1200;sheet.height=1800;
    var sctx=sheet.getContext("2d");sctx.fillStyle="#fff";sctx.fillRect(0,0,1200,1800);
    for(var r=0;r<4;r++)for(var col=0;col<2;col++)
      sctx.drawImage(c2,40+col*580,40+r*440,540,405);
    showDownload(await canvasBlob(sheet,"image/jpeg",0.92),opts.name);return;
  }
  showDownload(await canvasBlob(c2,opts.type||"image/jpeg",opts.quality||0.85),opts.name);
 }catch(e){err("Error: "+e.message,"Error: "+e.message)}
}
tools["image-compressor"]=function(){processImage({quality:(num("amount")||70)/100,name:"compressed.jpg",maxW:1920})};
tools["image-resizer"]=function(){
 var w=num("amount"),h=num("rate");
 if(!need(w>0,"Enter width in pixels.","Width pixels me daalein."))return;
 processImage({width:w,height:h>0?h:undefined,name:"resized.jpg",quality:0.9});
};
tools["ssc-photo-and-signature-resizer"]=function(){
 var type=val("type");
 if(type==="signature")processImage({width:280,height:90,targetKB:20,name:"ssc-signature.jpg",whiteBg:true});
 else processImage({width:276,height:354,targetKB:50,name:"ssc-photo.jpg"});
};
tools["signature-resizer-20kb"]=function(){processImage({width:400,height:150,targetKB:20,name:"signature-20kb.jpg",whiteBg:true})};
tools["passport-photo-maker"]=function(){processImage({width:413,height:531,passport:true,name:"passport-sheet.jpg"})};
/* ---------- PDF tools (pdf-lib / pdf.js) ---------- */
async function pdfLib(){await loadScript(PDFLIB);return window.PDFLib}
tools["merge-pdf"]=async function(){
 var files=$("file").files;
 if(!need(files.length>=2,"Choose at least 2 PDF files.","Kam se kam 2 PDF file chunein."))return;
 try{out("⏳ Merging…");var lib=await pdfLib();
  var merged=await lib.PDFDocument.create();
  for(var i=0;i<files.length;i++){
    if(!checkFile(files[i],["application/pdf",".pdf"],25))return;
    var doc=await lib.PDFDocument.load(await files[i].arrayBuffer());
    var pages=await merged.copyPages(doc,doc.getPageIndices());
    pages.forEach(function(p){merged.addPage(p)});
  }
  showDownload(new Blob([await merged.save()],{type:"application/pdf"}),"merged.pdf");
 }catch(e){err("Merge failed: "+e.message,"Merge nahi hua: "+e.message)}
};
tools["compress-pdf"]=async function(){
 var f=$("file").files[0]; if(!checkFile(f,["application/pdf",".pdf"],25))return;
 try{out("⏳ Compressing…");var lib=await pdfLib();
  var doc=await lib.PDFDocument.load(await f.arrayBuffer());
  doc.setTitle("");doc.setAuthor("");doc.setProducer("ToolMitra");
  var bytes=await doc.save({useObjectStreams:true});
  showDownload(new Blob([bytes],{type:"application/pdf"}),"compressed.pdf");
  var r=$("result");r.innerHTML+="<br><small>Original: "+TM.fmt(f.size/1024)+" KB. Note: image-heavy PDF me zyada farak nahi padta.</small>";
 }catch(e){err("Compress failed: "+e.message,"Compress nahi hua: "+e.message)}
};
tools["jpg-to-pdf"]=async function(){
 var files=$("file").files;
 if(!need(files.length>=1,"Choose image(s).","Image chunein."))return;
 try{out("⏳ PDF ban raha hai…");var lib=await pdfLib();
  var doc=await lib.PDFDocument.create();
  for(var i=0;i<files.length;i++){
    var buf=await files[i].arrayBuffer(),img;
    if(files[i].type==="image/png")img=await doc.embedPng(buf);
    else img=await doc.embedJpg(buf);
    var page=doc.addPage([595,842]);
    var scale=Math.min(555/img.width,802/img.height);
    page.drawImage(img,{x:(595-img.width*scale)/2,y:(842-img.height*scale)/2,width:img.width*scale,height:img.height*scale});
  }
  showDownload(new Blob([await doc.save()],{type:"application/pdf"}),"images.pdf");
 }catch(e){err("Failed: "+e.message+" (PNG/JPG only)","Nahi hua: "+e.message+" (sirf PNG/JPG)")}
};
tools["pdf-to-word-converter"]=async function(){
 var f=$("file").files[0]; if(!checkFile(f,["application/pdf",".pdf"],25))return;
 try{out("⏳ Text nikal raha hai…");
  await loadScript(PDFJS);
  pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  var pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
  var text="";
  for(var i=1;i<=pdf.numPages;i++){
    var page=await pdf.getPage(i),tc=await page.getTextContent();
    text+=tc.items.map(function(it){return it.str}).join(" ")+"\n\n";
  }
  if(!text.trim()){err("No text found. Scanned PDF? OCR tool use karein.","Text nahi mila. Scanned PDF hai to OCR chahiye.");return}
  var html="<html><head><meta charset='utf-8'></head><body><pre style='font-family:sans-serif;white-space:pre-wrap'>"+TM.esc(text)+"</pre></body></html>";
  showDownload(new Blob(["\ufeff"+html],{type:"application/msword"}),"converted.doc");
 }catch(e){err("Failed: "+e.message,"Nahi hua: "+e.message)}
};
/* ---------- Invoice / rent receipt ---------- */
function printDoc(title,bodyHtml){
 var w=window.open("","_blank");
 if(!w){err("Popup blocked. Allow popups.","Popup band hai. Allow karein.");return}
 w.document.write("<html><head><title>"+TM.esc(title)+"</title><style>body{font-family:sans-serif;padding:32px;color:#111}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:8px;text-align:left}h2{margin:0}</style></head><body>"+bodyHtml+"<script>window.print()<\/script></body></html>");
 w.document.close();
}
tools["gst-invoice-generator"]=function(){
 var seller=val("name"),buyer=val("buyer"),item=val("item"),amt=num("amount"),rate=num("rate")||18,gstin=val("phone");
 if(!need(seller&&buyer&&amt>0,"Fill seller, buyer and amount.","Seller, buyer aur amount bharein."))return;
 var gst=amt*rate/100;
 printDoc("GST Invoice",
 "<h2>TAX INVOICE</h2><p><b>"+TM.esc(seller)+"</b>"+(gstin?"<br>GSTIN: "+TM.esc(gstin):"")+"</p>"+
 "<p>Bill To: <b>"+TM.esc(buyer)+"</b><br>Date: "+new Date().toLocaleDateString("en-IN")+"</p>"+
 "<table><tr><th>Description</th><th>Amount</th></tr><tr><td>"+TM.esc(item||"Goods/Services")+"</td><td>₹"+TM.fmt(amt)+"</td></tr>"+
 "<tr><td>CGST ("+(rate/2)+"%)</td><td>₹"+TM.fmt(gst/2)+"</td></tr>"+
 "<tr><td>SGST ("+(rate/2)+"%)</td><td>₹"+TM.fmt(gst/2)+"</td></tr>"+
 "<tr><th>Total</th><th>₹"+TM.fmt(amt+gst)+"</th></tr></table>"+
 "<p><small>Generated with ToolMitra. Roz invoice ke liye BillBook AI app dekhein.</small></p>");
 out('<span class="success">✓ Invoice print window me khul gaya. Wahan se PDF save kar lein.</span>');
};
tools["rent-receipt-generator-hra"]=function(){
 var tenant=val("name"),landlord=val("buyer"),amt=num("amount"),month=val("item");
 if(!need(tenant&&landlord&&amt>0,"Fill tenant, landlord and rent.","Kirayedaar, makan malik aur rent bharein."))return;
 printDoc("Rent Receipt",
 "<h2>RENT RECEIPT</h2><p>Received with thanks from <b>"+TM.esc(tenant)+"</b> a sum of <b>₹"+TM.fmt(amt)+
 "</b> towards rent for the month of <b>"+TM.esc(month||"")+"</b>.</p>"+
 "<p>Date: "+new Date().toLocaleDateString("en-IN")+"</p><br><p>Landlord: <b>"+TM.esc(landlord)+"</b><br>Signature: _______________</p>");
 out('<span class="success">✓ Receipt print window me khul gayi.</span>');
};
/* ---------- dispatch ---------- */
document.addEventListener("DOMContentLoaded",function(){
 var slug=document.body.dataset.tool,btn=$("runBtn");
 if(btn&&tools[slug])btn.onclick=function(){
   try{var r=tools[slug]();if(r&&r.catch)r.catch(function(e){err(e.message,e.message)})}
   catch(e){err(e.message,e.message)}
 };
 var file=$("file");
 if(file)file.addEventListener("change",function(){
   var names=[];for(var i=0;i<file.files.length;i++)names.push(file.files[i].name);
   var el=$("fileName");if(el)el.textContent=names.join(", ");
 });
});
})();

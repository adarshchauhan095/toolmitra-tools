// AllFreeTools tool logic. All processing in browser; files never uploaded.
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
  doc.setTitle("");doc.setAuthor("");doc.setProducer("AllFreeTools");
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
 "<p><small>Generated with AllFreeTools. Roz invoice ke liye BillBook AI app dekhein.</small></p>");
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

/* ---------- expansion tools ---------- */
tools["url-encoder-decoder"]=async function(){
try{out(TM.esc(val("type")==="enc"?encodeURIComponent(val("text")):decodeURIComponent(val("text").trim())))}catch(e){err("Invalid encoded URL.","Galat encoded URL hai.")}
};
tools["html-entity-converter"]=async function(){
var t=val("text");if(val("type")==="enc"){out(TM.esc(t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")))}else{var d=document.createElement("textarea");d.innerHTML=t;out(TM.esc(d.value))}
};
tools["css-minifier"]=async function(){
var t=val("text");if(!need(t.trim(),"Paste CSS.","CSS paste karein."))return;var r=t.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\s+/g," ").replace(/\s*([{}:;,>])\s*/g,"$1").replace(/;}/g,"}").trim();out(TM.esc(r)+"\n\n<b>Size:</b> "+t.length+" → "+r.length+" chars ("+Math.round((1-r.length/t.length)*100)+"% kam)");
};
tools["js-minifier"]=async function(){
var t=val("text");if(!need(t.trim(),"Paste JS.","JS paste karein."))return;var r=t.replace(/\/\*[\s\S]*?\*\//g,"").replace(/(^|[^:])\/\/.*$/gm,"$1").replace(/\s+/g," ").replace(/\s*([{}();,:=+\-*/<>])\s*/g,"$1").trim();out(TM.esc(r)+"\n\n<b>Size:</b> "+t.length+" → "+r.length+" chars\n<small>Basic minifier hai — strings/regex wale code ko test karke use karein.</small>");
};
tools["uuid-generator"]=async function(){
var n=Math.min(100,Math.max(1,num("amount")||10)),a=[];for(var i=0;i<n;i++){a.push(crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)}))}out(TM.esc(a.join("\n")));
};
tools["hash-generator"]=async function(){
var t=val("text");if(!need(t,"Enter text.","Text daalein."))return;var buf=await crypto.subtle.digest(val("type"),new TextEncoder().encode(t));var hex=Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,"0")}).join("");out("<b>"+val("type")+":</b>\n"+hex);
};
tools["jwt-decoder"]=async function(){
try{var p=val("text").trim().split(".");if(p.length<2)throw 0;function dec(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return JSON.stringify(JSON.parse(decodeURIComponent(escape(atob(s)))),null,2)}out("<b>Header:</b>\n"+TM.esc(dec(p[0]))+"\n\n<b>Payload:</b>\n"+TM.esc(dec(p[1]))+"\n\n<small>Signature verify nahi hua — sirf decode hai.</small>")}catch(e){err("Invalid JWT.","Galat JWT hai.")}
};
tools["regex-tester"]=async function(){
try{var re=new RegExp(val("name"),val("item").replace(/[^gimsuy]/g,"")||"g");var t=val("text"),m=t.match(re);out("<b>Matches:</b> "+(m?m.length:0)+(m?"\n"+TM.esc(m.join("\n")):""))}catch(e){err("Invalid regex: "+e.message,"Galat regex: "+e.message)}
};
tools["color-converter"]=async function(){
var hex=val("name")||"#6c3df4";var r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);var mx=Math.max(r,g,b)/255,mn=Math.min(r,g,b)/255,l=(mx+mn)/2,s=mx===mn?0:(l>0.5?(mx-mn)/(2-mx-mn):(mx-mn)/(mx+mn));var h=0;if(mx!==mn){var d=mx-mn;if(mx===r/255)h=((g-b)/255/d+(g<b?6:0));else if(mx===g/255)h=(b-r)/255/d+2;else h=(r-g)/255/d+4;h*=60}out('<div style="height:60px;border-radius:10px;background:'+hex+'"></div><b>HEX:</b> '+hex.toUpperCase()+"\n<b>RGB:</b> rgb("+r+", "+g+", "+b+")\n<b>HSL:</b> hsl("+Math.round(h)+", "+Math.round(s*100)+"%, "+Math.round(l*100)+"%)");
};
tools["lorem-ipsum-generator"]=async function(){
var w="lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat".split(" ");var n=Math.min(20,Math.max(1,num("amount")||3)),outArr=[];for(var i=0;i<n;i++){var s=[];for(var j=0;j<4;j++){var len=6+Math.floor(Math.random()*8),sent=[];for(var k=0;k<len;k++)sent.push(w[Math.floor(Math.random()*w.length)]);sent[0]=sent[0][0].toUpperCase()+sent[0].slice(1);s.push(sent.join(" ")+".")}outArr.push(s.join(" "))}out(TM.esc(outArr.join("\n\n")));
};
tools["markdown-preview"]=async function(){
var t=TM.esc(val("text"));t=t.replace(/^### (.*)$/gm,"<h3>$1</h3>").replace(/^## (.*)$/gm,"<h2>$1</h2>").replace(/^# (.*)$/gm,"<h1>$1</h1>").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\*(.+?)\*/g,"<i>$1</i>").replace(/`(.+?)`/g,"<code>$1</code>").replace(/^- (.*)$/gm,"• $1").replace(/\n/g,"<br>");out(t||"Markdown likhein…");
};
tools["csv-to-json"]=async function(){
var lines=val("text").trim().split(/\r?\n/).filter(Boolean);if(!need(lines.length>1,"CSV with header daalein.","Header ke saath CSV daalein."))return;var head=lines[0].split(",").map(function(s){return s.trim()});var arr=lines.slice(1).map(function(l){var v=l.split(","),o={};head.forEach(function(h,i){o[h]=(v[i]||"").trim()});return o});out(TM.esc(JSON.stringify(arr,null,2)));
};
tools["json-to-csv"]=async function(){
try{var a=JSON.parse(val("text"));if(!Array.isArray(a)||!a.length)throw 0;var keys=Object.keys(a[0]);var csv=keys.join(",")+"\n"+a.map(function(o){return keys.map(function(k){var v=String(o[k]==null?"":o[k]);return v.indexOf(",")>-1?'"'+v.replace(/"/g,'""')+'"':v}).join(",")}).join("\n");out(TM.esc(csv))}catch(e){err("Valid JSON array daalein.","Sahi JSON array daalein.")}
};
tools["xml-formatter"]=async function(){
var t=val("text").trim();if(!need(t,"XML daalein.","XML daalein."))return;var doc=new DOMParser().parseFromString(t,"text/xml");if(doc.querySelector("parsererror")){err("Invalid XML.","Galat XML hai.");return}var s=new XMLSerializer().serializeToString(doc);var pad=0,lines=s.replace(/></g,">\n<").split("\n").map(function(l){if(/^<\//.test(l))pad--;var r="  ".repeat(Math.max(0,pad))+l;if(/^<[^!?/][^>]*[^/]>$/.test(l)&&l.indexOf("</")===-1)pad++;return r});out(TM.esc(lines.join("\n")));
};
tools["sql-formatter"]=async function(){
var t=val("text").trim();if(!need(t,"SQL daalein.","SQL daalein."))return;var kw=["SELECT","FROM","WHERE","JOIN","LEFT JOIN","RIGHT JOIN","INNER JOIN","GROUP BY","ORDER BY","HAVING","LIMIT","INSERT INTO","VALUES","UPDATE","SET","DELETE FROM","AND","OR"];var r=" "+t.replace(/\s+/g," ")+" ";kw.forEach(function(k){r=r.replace(new RegExp("\\b"+k+"\\b","gi"),"\n"+k)});out(TM.esc(r.trim()));
};
tools["diff-checker"]=async function(){
var a=val("text").split("\n"),b=val("text2").split("\n"),res=[],max=Math.max(a.length,b.length);for(var i=0;i<max;i++){if(a[i]===b[i])res.push("  "+(a[i]||""));else{if(a[i]!=null)res.push("- "+a[i]);if(b[i]!=null)res.push("+ "+b[i])}}out(TM.esc(res.join("\n")));
};
tools["timestamp-converter"]=async function(){
var v=val("name").trim();if(!need(v,"Timestamp ya date daalein.","Timestamp ya date daalein."))return;if(/^\d+$/.test(v)){var ms=v.length>10?+v:+v*1000;out("<b>Date:</b> "+new Date(ms).toLocaleString("en-IN")+"\n<b>ISO:</b> "+new Date(ms).toISOString())}else{var d=new Date(v);if(isNaN(d)){err("Galat date.","Galat date.");return}out("<b>Unix (seconds):</b> "+Math.floor(d.getTime()/1000)+"\n<b>Unix (ms):</b> "+d.getTime())}
};
tools["number-base-converter"]=async function(){
var n=parseInt(val("name").trim(),+val("type"));if(!need(!isNaN(n),"Sahi number daalein.","Sahi number daalein."))return;out("<b>Binary:</b> "+n.toString(2)+"\n<b>Octal:</b> "+n.toString(8)+"\n<b>Decimal:</b> "+n+"\n<b>Hex:</b> "+n.toString(16).toUpperCase());
};
tools["slug-generator"]=async function(){
var s=val("name").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");out("<b>Slug:</b> "+TM.esc(s));
};
tools["meta-tag-generator"]=async function(){
var t=TM.esc(val("name")),d=TM.esc(val("text")),u=TM.esc(val("item"));out(TM.esc('<title>'+val("name")+'</title>\n<meta name="description" content="'+val("text")+'">\n<meta property="og:title" content="'+val("name")+'">\n<meta property="og:description" content="'+val("text")+'">\n<meta property="og:url" content="'+val("item")+'">\n<meta property="og:type" content="website">\n<meta name="twitter:card" content="summary">'));
};
tools["robots-txt-generator"]=async function(){
var r="User-agent: *\n";if(val("type")==="allow")r+="Allow: /\n";else if(val("type")==="block")r+="Disallow: /\n";else r+="Disallow: /admin/\nDisallow: /private/\nAllow: /\n";if(val("name").trim())r+="Sitemap: "+val("name").trim()+"\n";out(TM.esc(r));
};
tools["sitemap-generator"]=async function(){
var urls=val("text").split("\n").map(function(s){return s.trim()}).filter(Boolean);if(!need(urls.length,"URLs daalein.","URLs daalein."))return;var today=new Date().toISOString().slice(0,10);var x='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(function(u){return "<url><loc>"+TM.esc(u)+"</loc><lastmod>"+today+"</lastmod></url>"}).join("\n")+"\n</urlset>";out(TM.esc(x));
};
tools["user-agent-parser"]=async function(){
var ua=val("text").trim()||navigator.userAgent;var browser=/Edg\//.test(ua)?"Edge":/OPR\//.test(ua)?"Opera":/Chrome\//.test(ua)?"Chrome":/Firefox\//.test(ua)?"Firefox":/Safari\//.test(ua)?"Safari":"Unknown";var os=/Windows/.test(ua)?"Windows":/Android/.test(ua)?"Android":/iPhone|iPad/.test(ua)?"iOS":/Mac OS/.test(ua)?"macOS":/Linux/.test(ua)?"Linux":"Unknown";out("<b>Browser:</b> "+browser+"\n<b>OS:</b> "+os+"\n<b>Mobile:</b> "+(/Mobi|Android|iPhone/.test(ua)?"Haan":"Nahi")+"\n<b>UA:</b> "+TM.esc(ua));
};
tools["screen-resolution-checker"]=async function(){
out("<b>Screen:</b> "+screen.width+" × "+screen.height+" px\n<b>Window:</b> "+window.innerWidth+" × "+window.innerHeight+" px\n<b>Pixel ratio:</b> "+window.devicePixelRatio+"\n<b>Color depth:</b> "+screen.colorDepth+"-bit\n<b>Orientation:</b> "+(screen.width>screen.height?"Landscape":"Portrait"));
};
tools["keyboard-tester"]=async function(){
var el=$("name");out("Keys dabayein, yahan dikhega…");el.focus();el.onkeydown=function(e){out("<b>Key:</b> "+TM.esc(e.key)+"\n<b>Code:</b> "+TM.esc(e.code)+"\n<b>KeyCode:</b> "+e.keyCode)};
};
tools["typing-speed-test"]=async function(){
var target="The quick brown fox jumps over the lazy dog near the river bank today";var t=val("text").trim();if(!window._tmTypeStart){window._tmTypeStart=Date.now();out("Timer shuru! Sentence type karke dobara Run dabayein.");return}var mins=(Date.now()-window._tmTypeStart)/60000;window._tmTypeStart=null;var words=t?t.split(/\s+/).length:0;var correct=0;for(var i=0;i<Math.min(t.length,target.length);i++)if(t[i]===target[i])correct++;out("<b>Speed:</b> "+Math.round(words/Math.max(mins,0.01))+" WPM\n<b>Accuracy:</b> "+(t.length?Math.round(correct/t.length*100):0)+"%\n<b>Time:</b> "+Math.round(mins*60)+" seconds");
};
tools["stopwatch-timer"]=async function(){
if(window._tmSw){clearInterval(window._tmSw);window._tmSw=null;out("<b>Ruka:</b> "+$("result").textContent);return}var start=Date.now();window._tmSw=setInterval(function(){var s=(Date.now()-start)/1000;var m=Math.floor(s/60),sec=(s%60).toFixed(1);$("result").innerHTML="<b>"+String(m).padStart(2,"0")+":"+String(sec).padStart(4,"0")+"</b> — rokne ke liye Run dobara dabayein"},100);
};
tools["random-number-generator"]=async function(){
var mn=num("amount"),mx=num("rate"),n=Math.min(100,Math.max(1,num("years")||1));if(!need(mx>=mn,"Max, min se bada ho.","Max, min se bada ho."))return;var a=[];for(var i=0;i<n;i++)a.push(mn+Math.floor(Math.random()*(mx-mn+1)));out("<b>"+a.join(", ")+"</b>");
};
tools["dice-roller"]=async function(){
var n=Math.min(6,Math.max(1,num("amount")||1)),a=[],sum=0;for(var i=0;i<n;i++){var d=1+Math.floor(Math.random()*6);a.push("⚀⚁⚂⚃⚄⚅"[d-1]+" "+d);sum+=d}out("<span style='font-size:34px'>"+a.join("  ")+"</span>\n<b>Total:</b> "+sum);
};
tools["coin-flip"]=async function(){
out("<span style='font-size:44px'>🪙</span>\n<b>"+(Math.random()<0.5?"Heads (Chit)":"Tails (Pat)")+"</b>");
};
tools["decision-wheel"]=async function(){
var o=val("text").split("\n").map(function(s){return s.trim()}).filter(Boolean);if(!need(o.length>1,"Kam se kam 2 option daalein.","Kam se kam 2 option daalein."))return;out("🎡 Chuna gaya:\n<b style='font-size:26px'>"+TM.esc(o[Math.floor(Math.random()*o.length)])+"</b>");
};
tools["remove-duplicate-lines"]=async function(){
var seen={},r=[];val("text").split("\n").forEach(function(l){if(!seen[l]){seen[l]=1;r.push(l)}});out(TM.esc(r.join("\n"))+"\n\n<b>Lines:</b> "+r.length);
};
tools["sort-lines"]=async function(){
var a=val("text").split("\n");if(val("type")==="az")a.sort();else if(val("type")==="za")a.sort().reverse();else a.sort(function(x,y){return x.length-y.length});out(TM.esc(a.join("\n")));
};
tools["reverse-text"]=async function(){
var t=val("text");out(TM.esc(val("type")==="word"?t.trim().split(/\s+/).reverse().join(" "):t.split("").reverse().join("")));
};
tools["text-repeater"]=async function(){
var n=Math.min(1000,Math.max(1,num("amount")||10));var sep=val("type")==="line"?"\n":val("type")==="space"?" ":"";out(TM.esc(Array(n).fill(val("name")).join(sep)));
};
tools["find-and-replace"]=async function(){
if(!need(val("name"),"Dhundhne wala shabd daalein.","Dhundhne wala shabd daalein."))return;var count=val("text").split(val("name")).length-1;out(TM.esc(val("text").split(val("name")).join(val("item")))+"\n\n<b>"+count+" jagah badla gaya.</b>");
};
tools["character-counter"]=async function(){
var t=val("text");out("<b>Characters:</b> "+t.length+"\n<b>Bina space:</b> "+t.replace(/\s/g,"").length+"\n<b>Words:</b> "+(t.trim()?t.trim().split(/\s+/).length:0)+"\n<b>Lines:</b> "+(t?t.split("\n").length:0)+"\n<b>Bytes (UTF-8):</b> "+new TextEncoder().encode(t).length);
};
tools["reading-time-calculator"]=async function(){
var w=val("text").trim()?val("text").trim().split(/\s+/).length:0;out("<b>Words:</b> "+w+"\n<b>Padhne me:</b> "+Math.max(1,Math.round(w/200))+" min\n<b>Bolne me:</b> "+Math.max(1,Math.round(w/130))+" min");
};
tools["fancy-text-generator"]=async function(){
var t=val("name");function map(a,b){var r="";for(var i=0;i<t.length;i++){var c=t[i];if(c>="A"&&c<="Z")r+=String.fromCodePoint(a+c.charCodeAt(0)-65);else if(c>="a"&&c<="z")r+=String.fromCodePoint(b+c.charCodeAt(0)-97);else r+=c}return r}out("<b>Bold:</b> "+TM.esc(map(0x1D400,0x1D41A))+"\n<b>Italic:</b> "+TM.esc(map(0x1D434,0x1D44E))+"\n<b>Script:</b> "+TM.esc(map(0x1D49C,0x1D4B6))+"\n<b>Double:</b> "+TM.esc(map(0x1D538,0x1D552)));
};
tools["morse-code-converter"]=async function(){
var M={A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--..","0":"-----","1":".----","2":"..---","3":"...--","4":"....-","5":".....","6":"-....","7":"--...","8":"---..","9":"----."};if(val("type")==="enc"){out(TM.esc(val("text").toUpperCase().split("").map(function(c){return c===" "?"/":(M[c]||"")}).join(" ")))}else{var rev={};Object.keys(M).forEach(function(k){rev[M[k]]=k});out(TM.esc(val("text").trim().split(/\s+/).map(function(c){return c==="/"? " ":(rev[c]||"?")}).join("")))}
};
tools["text-to-binary"]=async function(){
if(val("type")==="enc"){out(TM.esc(val("text").split("").map(function(c){return c.charCodeAt(0).toString(2).padStart(8,"0")}).join(" ")))}else{out(TM.esc(val("text").trim().split(/\s+/).map(function(b){return String.fromCharCode(parseInt(b,2)||0)}).join("")))}
};
tools["caesar-cipher"]=async function(){
var sh=(num("amount")||3)%26;if(val("type")==="dec")sh=(26-sh)%26;out(TM.esc(val("text").replace(/[a-z]/gi,function(c){var b=c<="Z"?65:97;return String.fromCharCode((c.charCodeAt(0)-b+sh)%26+b)})));
};
tools["rot13-converter"]=async function(){
out(TM.esc(val("text").replace(/[a-z]/gi,function(c){var b=c<="Z"?65:97;return String.fromCharCode((c.charCodeAt(0)-b+13)%26+b)})));
};
tools["duplicate-word-finder"]=async function(){
var words=val("text").toLowerCase().match(/[a-z0-9]+/g)||[],count={};words.forEach(function(w){count[w]=(count[w]||0)+1});var dup=Object.keys(count).filter(function(w){return count[w]>1}).sort(function(a,b){return count[b]-count[a]});out(dup.length?dup.map(function(w){return w+" — "+count[w]+" baar"}).join("\n"):"Koi duplicate shabd nahi mila. ✓");
};
tools["paragraph-generator"]=async function(){
var topic=val("name")||"ye vishay";var tpl=["{t} hamare jeevan ka ek mahatvapurna hissa hai. Iske baare me jaanna har kisi ke liye faydemand hai, kyunki isse hamari samajh badhti hai aur hum sahi faisle le sakte hain.","Aaj ke samay me {t} ka mahatva aur bhi badh gaya hai. Jo log is par dhyaan dete hain, ve aage chal kar safal hote hain. Isliye humein iske baare me lagataar seekhte rehna chahiye.","Ant me kaha ja sakta hai ki {t} par mehnat aur lagan se kaam karne se achhe parinaam milte hain. Yahi iska sabse bada laabh hai."];var n=Math.min(3,Math.max(1,num("amount")||2));out(TM.esc(tpl.slice(0,n).map(function(s){return s.split("{t}").join(topic)}).join("\n\n")));
};
tools["remove-extra-spaces"]=async function(){
out(TM.esc(val("text").replace(/[ \t]+/g," ").replace(/\n{3,}/g,"\n\n").split("\n").map(function(l){return l.trim()}).join("\n").trim()));
};
tools["discount-calculator"]=async function(){
var p=num("amount"),d=num("rate");if(!need(p>0,"Price daalein.","Price daalein."))return;out("<b>Bachat:</b> ₹"+TM.fmt(p*d/100)+"\n<b>Final price:</b> ₹"+TM.fmt(p-p*d/100));
};
tools["profit-margin-calculator"]=async function(){
var c=num("amount"),s=num("rate");if(!need(c>0&&s>0,"Dono price daalein.","Dono price daalein."))return;out("<b>Profit:</b> ₹"+TM.fmt(s-c)+"\n<b>Margin:</b> "+TM.fmt((s-c)/s*100)+"%\n<b>Markup:</b> "+TM.fmt((s-c)/c*100)+"%");
};
tools["compound-interest-calculator"]=async function(){
var p=num("amount"),r=num("rate")/100,n=num("years");if(!need(p>0&&n>0,"Amount aur saal daalein.","Amount aur saal daalein."))return;var a=p*Math.pow(1+r,n);out("<b>Maturity:</b> ₹"+TM.fmt(a)+"\n<b>Interest:</b> ₹"+TM.fmt(a-p));
};
tools["simple-interest-calculator"]=async function(){
var p=num("amount"),si=p*num("rate")*num("years")/100;out("<b>Interest:</b> ₹"+TM.fmt(si)+"\n<b>Total:</b> ₹"+TM.fmt(p+si));
};
tools["loan-eligibility-calculator"]=async function(){
var sal=num("amount"),emiCap=sal*0.5-num("rate"),n=(num("years")||20)*12,r=0.09/12;if(!need(sal>0,"Salary daalein.","Salary daalein."))return;if(emiCap<=0){out("Existing EMI zyada hai — naya loan mushkil hai.");return}var loan=emiCap*(Math.pow(1+r,n)-1)/(r*Math.pow(1+r,n));out("<b>Max EMI capacity:</b> ₹"+TM.fmt(emiCap)+"\n<b>Eligible loan (andaz, 9% par):</b> ₹"+TM.fmt(loan)+"\n<small>Bank ke niyam alag ho sakte hain.</small>");
};
tools["retirement-calculator"]=async function(){
var m=num("amount"),r=num("rate")/1200,n=num("years")*12;if(!need(m>0&&n>0,"Bachat aur saal daalein.","Bachat aur saal daalein."))return;var fv=r===0?m*n:m*((Math.pow(1+r,n)-1)/r)*(1+r);out("<b>Jama:</b> ₹"+TM.fmt(m*n)+"\n<b>Retirement corpus (andaz):</b> ₹"+TM.fmt(fv));
};
tools["inflation-calculator"]=async function(){
var p=num("amount"),r=num("rate")/100,n=num("years");out("<b>"+n+" saal baad wahi cheez:</b> ₹"+TM.fmt(p*Math.pow(1+r,n))+"\n<b>Aaj ke ₹"+TM.fmt(p)+" ki keemat tab:</b> ₹"+TM.fmt(p/Math.pow(1+r,n)));
};
tools["currency-converter"]=async function(){
var a=num("amount"),r=num("rate");if(!need(a>0&&r>0,"Amount aur rate daalein.","Amount aur rate daalein."))return;out(val("type")==="toinr"?"<b>₹"+TM.fmt(a*r)+"</b>":"<b>"+TM.fmt(a/r)+" units</b>");
};
tools["tip-calculator"]=async function(){
var b=num("amount"),tip=b*num("rate")/100,people=Math.max(1,num("years")||1);out("<b>Tip:</b> ₹"+TM.fmt(tip)+"\n<b>Total:</b> ₹"+TM.fmt(b+tip)+"\n<b>Har vyakti:</b> ₹"+TM.fmt((b+tip)/people));
};
tools["split-bill-calculator"]=async function(){
var b=num("amount"),n=num("rate");if(!need(b>0&&n>0,"Bill aur log daalein.","Bill aur log daalein."))return;out("<b>Har vyakti dega:</b> ₹"+TM.fmt(b/n));
};
tools["date-difference-calculator"]=async function(){
var a=new Date(val("dob")),b=new Date(val("dob2"));if(!need(!isNaN(a)&&!isNaN(b),"Dono date chunein.","Dono date chunein."))return;var days=Math.abs(Math.round((b-a)/864e5));out("<b>Din:</b> "+days+"\n<b>Hafte:</b> "+TM.fmt(days/7)+"\n<b>Mahine (andaz):</b> "+TM.fmt(days/30.44)+"\n<b>Saal:</b> "+TM.fmt(days/365.25));
};
tools["days-calculator"]=async function(){
var d=new Date(val("dob"));if(!need(!isNaN(d),"Date chunein.","Date chunein."))return;d.setDate(d.getDate()+num("amount"));out("<b>Nayi date:</b> "+d.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}));
};
tools["time-duration-calculator"]=async function(){
function mins(s){var p=s.split(":");return (+p[0]||0)*60+(+p[1]||0)}var diff=mins(val("item"))-mins(val("name"));if(diff<0)diff+=1440;out("<b>Duration:</b> "+Math.floor(diff/60)+" ghante "+(diff%60)+" minute\n<b>Total minute:</b> "+diff);
};
tools["speed-distance-time"]=async function(){
var d=num("amount"),s=num("rate");if(!need(d>0&&s>0,"Doori aur speed daalein.","Doori aur speed daalein."))return;var h=d/s;out("<b>Samay:</b> "+Math.floor(h)+" ghante "+Math.round((h%1)*60)+" minute");
};
tools["fuel-cost-calculator"]=async function(){
var d=num("amount"),m=num("rate"),p=num("years");if(!need(d>0&&m>0,"Doori aur mileage daalein.","Doori aur mileage daalein."))return;out("<b>Fuel lagega:</b> "+TM.fmt(d/m)+" litre\n<b>Kharcha:</b> ₹"+TM.fmt(d/m*p));
};
tools["electricity-bill-calculator"]=async function(){
var u=num("amount"),r=num("rate")||7;out("<b>Energy charge:</b> ₹"+TM.fmt(u*r)+"\n<small>Fixed charge, duty aur slab alag se jud sakte hain — bill se confirm karein.</small>");
};
tools["gold-price-calculator"]=async function(){
var w=num("amount"),r=num("rate"),mk=num("years");if(!need(w>0&&r>0,"Vajan aur rate daalein.","Vajan aur rate daalein."))return;var base=w*r,total=(base+base*mk/100)*1.03;out("<b>Sona:</b> ₹"+TM.fmt(base)+"\n<b>Making ke saath:</b> ₹"+TM.fmt(base+base*mk/100)+"\n<b>3% GST ke saath total:</b> ₹"+TM.fmt(total));
};
tools["percentage-change-calculator"]=async function(){
var a=num("amount"),b=num("rate");if(!need(a!==0,"Purani value zero na ho.","Purani value zero na ho."))return;var ch=(b-a)/Math.abs(a)*100;out("<b>Badlav:</b> "+TM.fmt(ch)+"% ("+(ch>=0?"badha ↑":"ghata ↓")+")");
};
tools["ratio-calculator"]=async function(){
var a=Math.round(num("amount")),b=Math.round(num("rate"));if(!need(a&&b,"Dono number daalein.","Dono number daalein."))return;function gcd(x,y){return y?gcd(y,x%y):x}var g=gcd(Math.abs(a),Math.abs(b));out("<b>Ratio:</b> "+(a/g)+" : "+(b/g));
};
tools["fraction-calculator"]=async function(){
var a=num("amount"),b=num("rate"),c=num("years"),d=num("item");if(!need(b&&d,"Denominator zero na ho.","Denominator zero na ho."))return;var n,dn,t=val("type");if(t==="add"){n=a*d+c*b;dn=b*d}else if(t==="sub"){n=a*d-c*b;dn=b*d}else if(t==="mul"){n=a*c;dn=b*d}else{n=a*d;dn=b*c}function gcd(x,y){x=Math.abs(x);y=Math.abs(y);return y?gcd(y,x%y):x}var g=gcd(n,dn)||1;out("<b>Result:</b> "+(n/g)+"/"+(dn/g)+" = "+TM.fmt(n/dn));
};
tools["scientific-calculator"]=async function(){
var x=num("amount"),y=num("rate"),t=val("type"),r;if(t==="pow")r=Math.pow(x,y);else if(t==="sqrt")r=Math.sqrt(x);else if(t==="log")r=Math.log10(x);else if(t==="ln")r=Math.log(x);else if(t==="sin")r=Math.sin(x*Math.PI/180);else if(t==="cos")r=Math.cos(x*Math.PI/180);else if(t==="tan")r=Math.tan(x*Math.PI/180);else{r=1;for(var i=2;i<=x;i++)r*=i}out("<b>Result:</b> "+TM.fmt(r));
};
tools["prime-number-checker"]=async function(){
var n=Math.floor(num("amount"));if(!need(n>=2,"2 ya bada number daalein.","2 ya bada number daalein."))return;var prime=true,factor=0;for(var i=2;i*i<=n;i++){if(n%i===0){prime=false;factor=i;break}}out(prime?"<b>"+n+" prime number hai ✓</b>":"<b>"+n+" prime nahi hai</b> — "+factor+" se kat jaata hai.");
};
tools["factorial-calculator"]=async function(){
var n=Math.floor(num("amount"));if(!need(n>=0&&n<=170,"0 se 170 ke beech daalein.","0 se 170 ke beech daalein."))return;var r=1n;for(var i=2n;i<=BigInt(n);i++)r*=i;out("<b>"+n+"! =</b> "+r.toString());
};
tools["lcm-hcf-calculator"]=async function(){
var a=Math.abs(Math.round(num("amount"))),b=Math.abs(Math.round(num("rate")));if(!need(a&&b,"Dono number daalein.","Dono number daalein."))return;function gcd(x,y){return y?gcd(y,x%y):x}var g=gcd(a,b);out("<b>HCF:</b> "+g+"\n<b>LCM:</b> "+(a*b/g));
};
tools["quadratic-equation-solver"]=async function(){
var a=num("amount"),b=num("rate"),c=num("years");if(!need(a!==0,"a zero na ho.","a zero na ho."))return;var d=b*b-4*a*c;if(d<0){out("Real roots nahi hain (discriminant negative hai).");return}out("<b>x₁:</b> "+TM.fmt((-b+Math.sqrt(d))/(2*a))+"\n<b>x₂:</b> "+TM.fmt((-b-Math.sqrt(d))/(2*a)));
};
tools["area-volume-calculator"]=async function(){
var a=num("amount"),b=num("rate"),c=num("years"),t=val("type"),r,u;if(t==="rect"){r=a*b;u="sq units"}else if(t==="circle"){r=Math.PI*a*a;u="sq units"}else if(t==="tri"){r=a*b/2;u="sq units"}else{r=a*b*c;u="cubic units"}out("<b>Result:</b> "+TM.fmt(r)+" "+u);
};
tools["ppf-calculator"]=async function(){
var p=num("amount"),r=num("rate")/100,n=num("years")||15;if(!need(p>0,"Saalana jama daalein.","Saalana jama daalein."))return;var bal=0;for(var i=0;i<n;i++)bal=(bal+p)*(1+r);out("<b>Jama:</b> ₹"+TM.fmt(p*n)+"\n<b>Maturity (andaz):</b> ₹"+TM.fmt(bal)+"\n<b>Byaj:</b> ₹"+TM.fmt(bal-p*n));
};
tools["epf-calculator"]=async function(){
var basic=num("amount"),r=num("rate")/100,n=num("years");if(!need(basic>0&&n>0,"Salary aur saal daalein.","Salary aur saal daalein."))return;var monthly=basic*0.12+basic*0.0367;var bal=0;for(var i=0;i<n;i++)bal=(bal+monthly*12)*(1+r);out("<b>Har mahine jama (employee+employer EPF hissa, andaz):</b> ₹"+TM.fmt(monthly)+"\n<b>"+n+" saal baad (andaz):</b> ₹"+TM.fmt(bal));
};
tools["nps-calculator"]=async function(){
var m=num("amount"),r=num("rate")/1200,n=num("years")*12;if(!need(m>0&&n>0,"Jama aur saal daalein.","Jama aur saal daalein."))return;var fv=m*((Math.pow(1+r,n)-1)/r)*(1+r);var annuity=fv*0.4;out("<b>Corpus (andaz):</b> ₹"+TM.fmt(fv)+"\n<b>60% ek-mushth:</b> ₹"+TM.fmt(fv*0.6)+"\n<b>40% annuity se pension (6% andaz):</b> ₹"+TM.fmt(annuity*0.06/12)+"/mahina");
};
tools["rd-calculator"]=async function(){
var m=num("amount"),r=num("rate")/400,n=num("years")*4;if(!need(m>0&&n>0,"Jama aur saal daalein.","Jama aur saal daalein."))return;var fv=0;for(var i=0;i<n*3;i++)fv=(fv+m)*Math.pow(1+r,1/3);out("<b>Jama:</b> ₹"+TM.fmt(m*n*3)+"\n<b>Maturity (andaz):</b> ₹"+TM.fmt(fv));
};
tools["gratuity-calculator"]=async function(){
var basic=num("amount"),y=num("years");if(!need(basic>0&&y>0,"Salary aur saal daalein.","Salary aur saal daalein."))return;if(y<5){out("Aam taur par gratuity 5 saal ki seva ke baad milti hai.");return}out("<b>Gratuity (andaz):</b> ₹"+TM.fmt(basic*15/26*y)+"\n<small>Formula: basic × 15/26 × saal. Company niyam alag ho sakte hain.</small>");
};
tools["hra-exemption-calculator"]=async function(){
var basic=num("amount"),hra=num("rate"),rent=num("years");var pct=val("type")==="metro"?0.5:0.4;var exempt=Math.max(0,Math.min(hra,rent-basic*0.1,basic*pct));out("<b>Tax-free HRA:</b> ₹"+TM.fmt(exempt)+"\n<b>Taxable HRA:</b> ₹"+TM.fmt(hra-exempt));
};
tools["tds-calculator"]=async function(){
var a=num("amount"),r=num("rate");out("<b>TDS katega:</b> ₹"+TM.fmt(a*r/100)+"\n<b>Haath me milega:</b> ₹"+TM.fmt(a-a*r/100)+"\n<small>Rate payment ke prakar par nirbhar hai.</small>");
};
tools["salary-breakup-calculator"]=async function(){
var ctc=num("amount");if(!need(ctc>0,"CTC daalein.","CTC daalein."))return;var basic=ctc*0.5,hra=basic*0.4,pf=Math.min(basic,180000)*0.12;var gross=ctc-pf;out("<b>Basic (50%):</b> ₹"+TM.fmt(basic)+"\n<b>HRA (basic ka 40%):</b> ₹"+TM.fmt(hra)+"\n<b>PF (employee, andaz):</b> ₹"+TM.fmt(pf)+"\n<b>Gross (andaz):</b> ₹"+TM.fmt(gross)+"\n<b>Monthly in-hand (tax se pehle, andaz):</b> ₹"+TM.fmt(gross/12));
};
tools["ctc-to-inhand-calculator"]=async function(){
var ctc=num("amount");if(!need(ctc>0,"CTC daalein.","CTC daalein."))return;var pf=Math.min(ctc*0.5,180000)*0.12;var taxable=Math.max(0,ctc-pf-75000);var slabs=[[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[Infinity,.30]],tax=0,prev=0;for(var i=0;i<slabs.length;i++){if(taxable>prev)tax+=(Math.min(taxable,slabs[i][0])-prev)*slabs[i][1];prev=slabs[i][0]}if(taxable<=1200000)tax=0;tax*=1.04;var inhand=(ctc-pf-tax)/12;out("<b>PF (andaz):</b> ₹"+TM.fmt(pf)+"\n<b>Income tax (new regime, andaz):</b> ₹"+TM.fmt(tax)+"\n<b>Monthly in-hand (andaz):</b> ₹"+TM.fmt(inhand));
};
tools["home-loan-emi-calculator"]=async function(){
var P=num("amount"),r=num("rate")/1200,n=num("years")*12,extra=num("item");if(!need(P>0&&n>0,"Loan aur saal daalein.","Loan aur saal daalein."))return;var emi=r===0?P/n:P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);var bal=P,months=0,interest=0;while(bal>0&&months<600){var i=bal*r;interest+=i;bal=bal+i-emi;months++;if(months%12===0)bal-=extra}out("<b>EMI:</b> ₹"+TM.fmt(emi)+"\n<b>Total interest:</b> ₹"+TM.fmt(interest)+"\n<b>Loan khatm:</b> "+Math.floor(months/12)+" saal "+(months%12)+" mahine me");
};
tools["car-loan-calculator"]=async function(){
var loan=num("amount")-num("rate"),r=(num("item")||9)/1200,n=num("years")*12;if(!need(loan>0&&n>0,"Keemat aur saal daalein.","Keemat aur saal daalein."))return;var e=r===0?loan/n:loan*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);out("<b>Loan:</b> ₹"+TM.fmt(loan)+"\n<b>EMI:</b> ₹"+TM.fmt(e)+"\n<b>Total interest:</b> ₹"+TM.fmt(e*n-loan));
};
tools["education-loan-calculator"]=async function(){
var P=num("amount"),r=num("rate")/1200,n=num("years")*12;if(!need(P>0&&n>0,"Loan aur saal daalein.","Loan aur saal daalein."))return;var e=r===0?P/n:P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);out("<b>EMI:</b> ₹"+TM.fmt(e)+"\n<b>Total interest:</b> ₹"+TM.fmt(e*n-P)+"\n<small>Padhai ke dauraan byaj alag se jud sakta hai.</small>");
};
tools["sukanya-samriddhi-calculator"]=async function(){
var p=num("amount"),r=num("rate")/100;if(!need(p>0,"Saalana jama daalein.","Saalana jama daalein."))return;var bal=0;for(var i=0;i<21;i++){if(i<15)bal+=p;bal*=(1+r)}out("<b>Jama (15 saal):</b> ₹"+TM.fmt(p*15)+"\n<b>21 saal par maturity (andaz):</b> ₹"+TM.fmt(bal));
};
tools["stamp-duty-calculator"]=async function(){
var p=num("amount");if(!need(p>0,"Keemat daalein.","Keemat daalein."))return;var sd=p*num("rate")/100,reg=p*num("years")/100;out("<b>Stamp duty:</b> ₹"+TM.fmt(sd)+"\n<b>Registration:</b> ₹"+TM.fmt(reg)+"\n<b>Total extra:</b> ₹"+TM.fmt(sd+reg)+"\n<small>Dar rajya ke hisaab se alag hai — apne rajya ki dar daalein.</small>");
};
tools["scss-calculator"]=async function(){
var p=num("amount"),r=num("rate")/100;if(!need(p>0,"Rakam daalein.","Rakam daalein."))return;out("<b>Har 3 mahine byaj:</b> ₹"+TM.fmt(p*r/4)+"\n<b>Saalana byaj:</b> ₹"+TM.fmt(p*r)+"\n<b>5 saal me kul byaj:</b> ₹"+TM.fmt(p*r*5));
};
tools["image-to-base64"]=async function(){
var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],5))return;var reader=new FileReader();reader.onload=function(){out(TM.esc(reader.result)+"\n\n<b>Size:</b> "+TM.fmt(reader.result.length/1024)+" KB text")};reader.readAsDataURL(f);
};
tools["base64-to-image"]=async function(){
var t=val("text").trim();if(!need(t,"Base64 daalein.","Base64 daalein."))return;if(t.indexOf("data:")!==0)t="data:image/png;base64,"+t;out('<img class="preview" src="'+TM.esc(t)+'" alt="result"><br><a class="btn" href="'+TM.esc(t)+'" download="image.png">⬇ Download</a>');
};
tools["image-rotate-flip"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var t=val("type"),swap=(t==="90"||t==="270");var c=tmCanvas(swap?img.naturalHeight:img.naturalWidth,swap?img.naturalWidth:img.naturalHeight);var x=c.getContext("2d");x.translate(c.width/2,c.height/2);if(t==="flipx")x.scale(-1,1);else if(t==="flipy")x.scale(1,-1);else x.rotate(+t*Math.PI/180);x.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);showDownload(await canvasBlob(c,"image/jpeg",0.92),"rotated.jpg");
};
tools["image-grayscale"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var c=tmCanvas(img.naturalWidth,img.naturalHeight),x=c.getContext("2d");x.filter="grayscale(100%)";x.drawImage(img,0,0);showDownload(await canvasBlob(c,"image/jpeg",0.92),"bw.jpg");
};
tools["image-blur-pixelate"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var lvl=Math.min(50,Math.max(1,num("amount")||15));var c=tmCanvas(img.naturalWidth,img.naturalHeight),x=c.getContext("2d");if(val("type")==="blur"){x.filter="blur("+lvl+"px)";x.drawImage(img,0,0)}else{var s=Math.max(4,Math.round(img.naturalWidth/(lvl*2)));var small=tmCanvas(s,Math.max(4,Math.round(img.naturalHeight/(lvl*2))));small.getContext("2d").drawImage(img,0,0,small.width,small.height);x.imageSmoothingEnabled=false;x.drawImage(small,0,0,c.width,c.height)}showDownload(await canvasBlob(c,"image/jpeg",0.92),"blurred.jpg");
};
tools["image-watermark"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var c=tmCanvas(img.naturalWidth,img.naturalHeight),x=c.getContext("2d");x.drawImage(img,0,0);var size=Math.max(18,Math.round(c.width/18));x.font="bold "+size+"px sans-serif";x.fillStyle="rgba(255,255,255,0.75)";x.strokeStyle="rgba(0,0,0,0.5)";x.textAlign="right";var txt=val("name")||"© AllFreeTools";x.strokeText(txt,c.width-16,c.height-16);x.fillText(txt,c.width-16,c.height-16);showDownload(await canvasBlob(c,"image/jpeg",0.92),"watermarked.jpg");
};
tools["image-crop"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var ratio=parseFloat(val("type"));var w=img.naturalWidth,h=img.naturalHeight,cw=w,ch=w/ratio;if(ch>h){ch=h;cw=h*ratio}var c=tmCanvas(Math.round(cw),Math.round(ch));c.getContext("2d").drawImage(img,(w-cw)/2,(h-ch)/2,cw,ch,0,0,c.width,c.height);showDownload(await canvasBlob(c,"image/jpeg",0.92),"cropped.jpg");
};
tools["image-resize-kb"]=async function(){
var target=num("amount")||50;processImage({targetKB:target,name:"resized-"+target+"kb.jpg",maxW:1600});
};
tools["photo-background-color"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var c=tmCanvas(img.naturalWidth,img.naturalHeight),x=c.getContext("2d");x.fillStyle=val("name")||"#ffffff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0);showDownload(await canvasBlob(c,"image/jpeg",0.92),"bg-color.jpg");
};
tools["favicon-generator"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var sizes=[32,192,512],htmlOut="";for(var i=0;i<sizes.length;i++){var c=tmCanvas(sizes[i],sizes[i]);c.getContext("2d").drawImage(img,0,0,sizes[i],sizes[i]);var url=c.toDataURL("image/png");htmlOut+='<p><img src="'+url+'" width="48" height="48" alt=""> '+sizes[i]+"×"+sizes[i]+' <a class="btn" href="'+url+'" download="favicon-'+sizes[i]+'.png">⬇ Download</a></p>'}out(htmlOut);
};
tools["meme-generator"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var c=tmCanvas(img.naturalWidth,img.naturalHeight),x=c.getContext("2d");x.drawImage(img,0,0);var size=Math.max(24,Math.round(c.width/12));x.font="bold "+size+"px Impact, sans-serif";x.textAlign="center";x.fillStyle="#fff";x.strokeStyle="#000";x.lineWidth=Math.max(2,size/12);function draw(t,y){t=(t||"").toUpperCase();x.strokeText(t,c.width/2,y);x.fillText(t,c.width/2,y)}draw(val("name"),size+10);draw(val("item"),c.height-16);showDownload(await canvasBlob(c,"image/jpeg",0.92),"meme.jpg");
};
tools["image-color-palette"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var img=await tmImg();if(!img)return;var c=tmCanvas(80,80),x=c.getContext("2d");x.drawImage(img,0,0,80,80);var d=x.getImageData(0,0,80,80).data,buckets={};for(var i=0;i<d.length;i+=16){var r=Math.round(d[i]/32)*32,g=Math.round(d[i+1]/32)*32,b=Math.round(d[i+2]/32)*32;var k=r+","+g+","+b;buckets[k]=(buckets[k]||0)+1}var top=Object.keys(buckets).sort(function(a,b){return buckets[b]-buckets[a]}).slice(0,8);out(top.map(function(k){var p=k.split(",").map(Number);var hex="#"+p.map(function(v){return Math.min(255,v).toString(16).padStart(2,"0")}).join("").toUpperCase();return '<span style="display:inline-block;width:44px;height:44px;border-radius:8px;background:'+hex+';vertical-align:middle;margin:4px"></span> '+hex}).join("<br>"));
};
tools["exif-viewer"]=async function(){

async function tmImg(){var f=$("file").files[0];if(!checkFile(f,["image/jpeg","image/png","image/webp",".jpg",".jpeg",".png",".webp"],10))return null;return await imgFromFile(f)}
function tmCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var f=$("file").files[0];var img=await tmImg();if(!img)return;out("<b>File:</b> "+TM.esc(f.name)+"\n<b>Type:</b> "+TM.esc(f.type)+"\n<b>Size:</b> "+TM.fmt(f.size/1024)+" KB\n<b>Dimensions:</b> "+img.naturalWidth+" × "+img.naturalHeight+" px\n<b>Ratio:</b> "+TM.fmt(img.naturalWidth/img.naturalHeight));
};
tools["pdf-rotate"]=async function(){
var f=$("file").files[0];if(!checkFile(f,["application/pdf",".pdf"],25))return;out("⏳ Rotating…");var lib=await pdfLib();var doc=await lib.PDFDocument.load(await f.arrayBuffer());doc.getPages().forEach(function(p){p.setRotation(lib.degrees((p.getRotation().angle+ +val("type"))%360))});showDownload(new Blob([await doc.save()],{type:"application/pdf"}),"rotated.pdf");
};
tools["pdf-page-count"]=async function(){
var f=$("file").files[0];if(!checkFile(f,["application/pdf",".pdf"],25))return;var lib=await pdfLib();var doc=await lib.PDFDocument.load(await f.arrayBuffer());out("<b>Pages:</b> "+doc.getPageCount()+"\n<b>Size:</b> "+TM.fmt(f.size/1024)+" KB");
};
tools["pdf-to-text"]=async function(){
var f=$("file").files[0];if(!checkFile(f,["application/pdf",".pdf"],25))return;out("⏳ Text nikal raha hai…");await loadScript(PDFJS);pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";var pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;var text="";for(var i=1;i<=pdf.numPages;i++){var page=await pdf.getPage(i),tc=await page.getTextContent();text+=tc.items.map(function(it){return it.str}).join(" ")+"\n\n"}out(text.trim()?TM.esc(text):"Text nahi mila — scanned PDF lagti hai, OCR chahiye.");
};
tools["images-to-pdf"]=async function(){
tools["jpg-to-pdf"]();
};
tools["pdf-splitter"]=async function(){
var f=$("file").files[0];if(!checkFile(f,["application/pdf",".pdf"],25))return;out("⏳ Split ho raha hai…");var lib=await pdfLib();var src=await lib.PDFDocument.load(await f.arrayBuffer());var total=src.getPageCount(),idx=[];val("name").split(",").forEach(function(part){var m=part.trim().match(/^(\d+)-(\d+)$/);if(m){for(var i=+m[1];i<=+m[2];i++)idx.push(i-1)}else if(/^\d+$/.test(part.trim()))idx.push(+part.trim()-1)});idx=idx.filter(function(i){return i>=0&&i<total});if(!need(idx.length,"Sahi pages daalein (kul "+total+" pages).","Sahi pages daalein."))return;var doc=await lib.PDFDocument.create();var pages=await doc.copyPages(src,idx);pages.forEach(function(p){doc.addPage(p)});showDownload(new Blob([await doc.save()],{type:"application/pdf"}),"split.pdf");
};
tools["pdf-delete-pages"]=async function(){
var f=$("file").files[0];if(!checkFile(f,["application/pdf",".pdf"],25))return;out("⏳ Pages hat rahe hain…");var lib=await pdfLib();var src=await lib.PDFDocument.load(await f.arrayBuffer());var total=src.getPageCount();var del=val("name").split(",").map(function(s){return parseInt(s)-1});var keep=[];for(var i=0;i<total;i++)if(del.indexOf(i)===-1)keep.push(i);if(!need(keep.length,"Sab pages nahi hata sakte.","Sab pages nahi hata sakte."))return;var doc=await lib.PDFDocument.create();var pages=await doc.copyPages(src,keep);pages.forEach(function(p){doc.addPage(p)});showDownload(new Blob([await doc.save()],{type:"application/pdf"}),"cleaned.pdf");
};
tools["quotation-generator"]=async function(){
if(!need(val("name")&&val("buyer")&&num("amount")>0,"Sab details bharein.","Sab details bharein."))return;printDoc("Quotation","<h2>QUOTATION</h2><p><b>"+TM.esc(val("name"))+"</b></p><p>To: <b>"+TM.esc(val("buyer"))+"</b><br>Date: "+new Date().toLocaleDateString("en-IN")+"</p><table><tr><th>Description</th><th>Amount</th></tr><tr><td>"+TM.esc(val("item"))+"</td><td>₹"+TM.fmt(num("amount"))+"</td></tr></table><p>Ye quotation 15 din ke liye valid hai.</p>");out('<span class="success">✓ Quotation print window me khul gaya.</span>');
};
tools["resume-builder"]=async function(){
if(!need(val("name"),"Naam daalein.","Naam daalein."))return;var skills=val("text").split(",").map(function(s){return "<li>"+TM.esc(s.trim())+"</li>"}).join("");var exp=val("text2").split("\n").map(function(s){return "<li>"+TM.esc(s)+"</li>"}).join("");printDoc("Resume","<h2>"+TM.esc(val("name"))+"</h2><p><b>"+TM.esc(val("item"))+"</b><br>"+TM.esc(val("phone"))+"</p><h3>Skills</h3><ul>"+skills+"</ul><h3>Experience & Education</h3><ul>"+exp+"</ul>");out('<span class="success">✓ Resume print window me khul gaya — PDF save kar lein.</span>');
};
tools["biodata-generator"]=async function(){
if(!need(val("name"),"Naam daalein.","Naam daalein."))return;printDoc("Biodata","<h2 style='text-align:center'>BIODATA</h2><table><tr><td><b>Naam</b></td><td>"+TM.esc(val("name"))+"</td></tr><tr><td><b>Janm Tithi</b></td><td>"+TM.esc(val("dob"))+"</td></tr><tr><td><b>Shiksha</b></td><td>"+TM.esc(val("item"))+"</td></tr><tr><td><b>Pita ka Naam</b></td><td>"+TM.esc(val("buyer"))+"</td></tr><tr><td><b>Sampark</b></td><td>"+TM.esc(val("phone"))+"</td></tr></table>");out('<span class="success">✓ Biodata print window me khul gaya.</span>');
};
tools["certificate-generator"]=async function(){
if(!need(val("name")&&val("item"),"Naam aur course daalein.","Naam aur course daalein."))return;printDoc("Certificate","<div style='border:4px double #6c3df4;padding:40px;text-align:center'><h2>Certificate of Completion</h2><p>Ye pramanit kiya jaata hai ki</p><h2>"+TM.esc(val("name"))+"</h2><p>ne safaltapurvak <b>"+TM.esc(val("item"))+"</b> poora kiya.</p><p>"+TM.esc(val("buyer"))+"<br>"+new Date().toLocaleDateString("en-IN")+"</p></div>");out('<span class="success">✓ Certificate print window me khul gaya.</span>');
};
tools["id-card-generator"]=async function(){
if(!need(val("name"),"Naam daalein.","Naam daalein."))return;printDoc("ID Card","<div style='width:320px;border:2px solid #6c3df4;border-radius:14px;padding:18px;text-align:center;font-family:sans-serif'><h3>"+TM.esc(val("buyer"))+"</h3><h2>"+TM.esc(val("name"))+"</h2><p>"+TM.esc(val("item"))+"<br>ID: "+TM.esc(val("phone"))+"</p></div>");out('<span class="success">✓ ID card print window me khul gaya.</span>');
};
tools["visiting-card-generator"]=async function(){
if(!need(val("name"),"Naam daalein.","Naam daalein."))return;printDoc("Visiting Card","<div style='width:340px;border:1px solid #999;border-radius:12px;padding:20px;font-family:sans-serif'><h2 style='margin:0'>"+TM.esc(val("name"))+"</h2><p style='color:#6c3df4'><b>"+TM.esc(val("item"))+"</b></p><p>📞 "+TM.esc(val("phone"))+"<br>📍 "+TM.esc(val("buyer"))+"</p></div>");out('<span class="success">✓ Card print window me khul gaya.</span>');
};
tools["leave-application-generator"]=async function(){
if(!need(val("name"),"Naam daalein.","Naam daalein."))return;var days=num("amount")||1;printDoc("Leave Application","<p>Seva me,<br>Pradhanacharya / Prabandhak Mahoday</p><p><b>Vishay: "+days+" din ki chhutti hetu prarthna patra</b></p><p>Mahoday, savinay nivedan hai ki "+TM.esc(val("buyer")||"kuchh zaroori kaaran")+" ke kaaran main "+days+" din tak upasthit nahi ho sakunga/sakungi. Kripya chhutti pradan karne ki kripa karein.</p><p>Dhanyavaad.<br>Aapka/Aapki,<br><b>"+TM.esc(val("name"))+"</b><br>"+TM.esc(val("item"))+"<br>"+new Date().toLocaleDateString("en-IN")+"</p>");out('<span class="success">✓ Arzi print window me khul gayi.</span>');
};
tools["resignation-letter-generator"]=async function(){
if(!need(val("name")&&val("buyer"),"Naam aur company daalein.","Naam aur company daalein."))return;printDoc("Resignation Letter","<p>"+new Date().toLocaleDateString("en-IN")+"</p><p>Dear Manager,</p><p>Main, <b>"+TM.esc(val("name"))+"</b> ("+TM.esc(val("item"))+"), "+TM.esc(val("buyer"))+" se apne pad se istifa deta/deti hoon. Mera aakhri kaam ka din <b>"+TM.esc(val("dob"))+"</b> hoga.</p><p>Yahan mile avsar aur sahyog ke liye dhanyavaad. Handover me poora sahyog karunga/karungi.</p><p>Sadar,<br><b>"+TM.esc(val("name"))+"</b></p>");out('<span class="success">✓ Letter print window me khul gaya.</span>');
};
tools["offer-letter-generator"]=async function(){
if(!need(val("name")&&val("buyer"),"Candidate aur company daalein.","Candidate aur company daalein."))return;printDoc("Offer Letter","<h2>"+TM.esc(val("buyer"))+"</h2><p>"+new Date().toLocaleDateString("en-IN")+"</p><p>Priya <b>"+TM.esc(val("name"))+"</b>,</p><p>Humein aapko <b>"+TM.esc(val("item"))+"</b> ke pad par niyukt karte hue khushi ho rahi hai. Aapki saalana salary <b>₹"+TM.fmt(num("amount"))+"</b> hogi.</p><p>Kripya is patra par hastakshar karke apni sahmati dein.</p><p>Sadar,<br>"+TM.esc(val("buyer"))+"</p>");out('<span class="success">✓ Offer letter print window me khul gaya.</span>');
};
tools["rent-agreement-draft"]=async function(){
if(!need(val("name")&&val("buyer"),"Dono ke naam daalein.","Dono ke naam daalein."))return;printDoc("Rent Agreement","<h2 style='text-align:center'>KI RAYA SAMJHAUTA (DRAFT)</h2><p>Ye samjhauta <b>"+TM.esc(val("name"))+"</b> (makan malik) aur <b>"+TM.esc(val("buyer"))+"</b> (kirayedaar) ke beech hua.</p><p>Makan: "+TM.esc(val("item"))+"<br>Mahina kiraya: <b>₹"+TM.fmt(num("amount"))+"</b></p><p>1. Kiraya har mahine ki 5 taarikh tak diya jayega.<br>2. Makan khaali karne se 1 mahina pehle soochna di jayegi.</p><p>Hastakshar: ______________ &nbsp; ______________</p><p><small>Ye sirf draft hai — kanooni salah aur stamp paper par registration karwayein.</small></p>");out('<span class="success">✓ Draft print window me khul gaya. Kanooni salah zaroor lein.</span>');
};
tools["affidavit-draft-generator"]=async function(){
if(!need(val("name")&&val("text"),"Naam aur ghoshna daalein.","Naam aur ghoshna daalein."))return;printDoc("Affidavit","<h2 style='text-align:center'>SHAPATH PATRA (DRAFT)</h2><p>Main, <b>"+TM.esc(val("name"))+"</b>, putra/putri <b>"+TM.esc(val("buyer"))+"</b>, nivaasi "+TM.esc(val("item"))+", shapath purvak ghoshna karta/karti hoon ki:</p><p>"+TM.esc(val("text"))+"</p><p>Upar di gayi jaankari meri jaankari me satya hai.</p><p>Hastakshar: ______________<br>"+new Date().toLocaleDateString("en-IN")+"</p><p><small>Draft hai — notary/stamp paper par kanooni salah se banwayein.</small></p>");out('<span class="success">✓ Draft print window me khul gaya.</span>');
};
tools["username-generator"]=async function(){
var base=(val("name")||"user").toLowerCase().replace(/[^a-z0-9]/g,"");var suf=["official","real","india","yt","gaming","vlogs","07","x","pro","daily","hub","wala"];var pre=["the","its","mr","i.am","hello"];var outArr=[];suf.forEach(function(s){outArr.push(base+"."+s)});pre.forEach(function(p){outArr.push(p+"."+base)});out(TM.esc(outArr.join("\n")));
};
tools["hashtag-generator"]=async function(){
var words=val("name").split(",").map(function(s){return s.trim().toLowerCase().replace(/\s+/g,"")}).filter(Boolean);if(!need(words.length,"Topic daalein.","Topic daalein."))return;var tags=[];words.forEach(function(w){tags.push("#"+w);tags.push("#"+w+"india");tags.push("#"+w+"lover")});tags.push("#viral","#trending","#reelsindia","#explorepage","#instagood");out(TM.esc(tags.join(" ")));
};
tools["caption-generator"]=async function(){
var t=val("name")||"ye pal";var caps=["✨ "+t+" — kuchh pal bas mehsoos karne ke liye hote hain.","📸 "+t+" vibes only.","Zindagi chhoti hai, "+t+" jaise pal bade hain. ❤️","No filter needed — "+t+" khud hi khoobsurat hai.",""+t+" mode: ON 🔥","Yaadein ban rahi hain… "+t+" edition."];out(TM.esc(caps.join("\n\n")));
};
tools["bio-generator"]=async function(){
var n=val("name")||"Main",job=val("item")||"Creator",city=val("buyer")||"India";out(TM.esc("👋 "+n+" | "+job+"\n📍 "+city+", India\n🚀 Sapne bade, mehnat roz\n📩 DM for work\n\n—\n\n"+job+" from "+city+". Building, learning and growing every day. ✨"));
};
tools["password-strength-checker"]=async function(){
var p=val("name");var score=0;if(p.length>=8)score++;if(p.length>=12)score++;if(/[a-z]/.test(p)&&/[A-Z]/.test(p))score++;if(/\d/.test(p))score++;if(/[^a-zA-Z0-9]/.test(p))score++;var labels=["Bahut kamzor 🔴","Kamzor 🟠","Theek-thaak 🟡","Majboot 🟢","Bahut majboot 💪"];out("<b>Strength:</b> "+labels[Math.min(4,score)]+" ("+score+"/5)\n<small>Ye password browser se bahar nahi gaya.</small>");
};
tools["otp-generator"]=async function(){
var n=Math.min(10,Math.max(4,num("amount")||6));var arr=new Uint32Array(n);crypto.getRandomValues(arr);var otp="";for(var i=0;i<n;i++)otp+=arr[i]%10;out("<b style='font-size:32px;letter-spacing:6px'>"+otp+"</b>");
};
tools["barcode-generator"]=async function(){
var text=(val("name")||"12345").toUpperCase().replace(/[^A-Z0-9 \-.$/+%]/g,"");var PAT={"0":"nnnwwnwnn","1":"wnnwnnnnw","2":"nnwwnnnnw","3":"wnwwnnnnn","4":"nnnwwnnnw","5":"wnnwwnnnn","6":"nnwwwnnnn","7":"nnnwnnwnw","8":"wnnwnnwnn","9":"nnwwnnwnn","A":"wnnnnwnnw","B":"nnwnnwnnw","C":"wnwnnwnnn","D":"nnnnwwnnw","E":"wnnnwwnnn","F":"nnwnwwnnn","G":"nnnnnwwnw","H":"wnnnnwwnn","I":"nnwnnwwnn","J":"nnnnwwwnn","K":"wnnnnnnww","L":"nnwnnnnww","M":"wnwnnnnwn","N":"nnnnwnnww","O":"wnnnwnnwn","P":"nnwnwnnwn","Q":"nnnnnnwww","R":"wnnnnnwwn","S":"nnwnnnwwn","T":"nnnnwnwwn","U":"wwnnnnnnw","V":"nwwnnnnnw","W":"wwwnnnnnn","X":"nwnnwnnnw","Y":"wwnnwnnnn","Z":"nwwnwnnnn","-":"nwnnnnwnw",".":"wwnnnnwnn"," ":"nwwnnnwnn","*":"nwnnwnwnn"};var full="*"+text+"*";var c=document.createElement("canvas");c.width=full.length*16+20;c.height=110;var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.fillStyle="#000";var px=10;for(var i=0;i<full.length;i++){var pat=PAT[full[i]]||PAT["0"];for(var j=0;j<9;j++){var w=pat[j]==="w"?3:1;if(j%2===0)x.fillRect(px,8,w,72);px+=w+1}px+=2}x.font="16px monospace";x.textAlign="center";x.fillText(text,c.width/2,100);var url=c.toDataURL("image/png");out('<img src="'+url+'" alt="barcode" style="background:#fff;padding:8px;border-radius:8px;max-width:100%"><br><a class="btn" href="'+url+'" download="barcode.png">⬇ Download</a>');
};
tools["name-generator"]=async function(){
var boy=["Aarav","Vivaan","Aditya","Arjun","Kabir","Reyansh","Ayaan","Krishna","Ishaan","Rohan"];var girl=["Aadhya","Ananya","Diya","Ira","Myra","Sara","Kiara","Anika","Navya","Pari"];var biz=["AllFreeTools","QuickKart","SewaHub","ApnaStore","KaamWala","DigitalDukaan","MitraMart","SuvidhaPoint"];var list=val("type")==="boy"?boy:val("type")==="girl"?girl:biz;out(TM.esc(list.join("\n")));
};
tools["countdown-timer"]=async function(){
var d=new Date(val("dob"));if(!need(!isNaN(d),"Date chunein.","Date chunein."))return;var diff=d-new Date();var days=Math.ceil(diff/864e5);out(days>=0?"<b>"+TM.esc(val("name")||"Event")+"</b> me <b>"+days+" din</b> bache hain.":"Wo date beet chuki hai ("+Math.abs(days)+" din pehle).");
};
tools["world-clock"]=async function(){
var cities=[["Delhi","Asia/Kolkata"],["Dubai","Asia/Dubai"],["London","Europe/London"],["New York","America/New_York"],["Singapore","Asia/Singapore"],["Sydney","Australia/Sydney"],["Tokyo","Asia/Tokyo"]];out(cities.map(function(c){return "<b>"+c[0]+":</b> "+new Date().toLocaleString("en-IN",{timeZone:c[1],hour:"2-digit",minute:"2-digit",day:"numeric",month:"short"})}).join("\n"));
};
tools["calendar-generator"]=async function(){
var y=num("amount")||2027,m=(num("rate")||1)-1;var first=new Date(y,m,1),days=new Date(y,m+1,0).getDate();var start=(first.getDay()+6)%7;var html="<b>"+first.toLocaleString("en-IN",{month:"long",year:"numeric"})+"</b><table><tr><th>Mo</th><th>Tu</th><th>We</th><th>Th</th><th>Fr</th><th>Sa</th><th>Su</th></tr><tr>";for(var i=0;i<start;i++)html+="<td></td>";for(var d=1;d<=days;d++){html+="<td>"+d+"</td>";if((start+d)%7===0&&d<days)html+="</tr><tr>"}html+="</tr></table>";out(html);
};
tools["india-holidays-2027"]=async function(){
var h=[["1 Jan","Nav Varsh"],["15 Jan","Makar Sankranti / Pongal"],["26 Jan","Gantantra Diwas"],["11 Feb","Vasant Panchami"],["6 Mar","Maha Shivaratri"],["21-22 Mar","Holi (andaz)"],["14 Apr","Ambedkar Jayanti / Baisakhi"],["15 Aug","Swatantrata Diwas"],["2 Oct","Gandhi Jayanti"],["Oct/Nov","Diwali (tithi anusaar)"],["25 Dec","Christmas"]];out(h.map(function(x){return "<b>"+x[0]+":</b> "+x[1]}).join("\n")+"\n<small>Tyohar ki taarikhein chandra tithi se badal sakti hain — calendar se confirm karein.</small>");
};
tools["ifsc-validator"]=async function(){
var v=val("name").trim().toUpperCase();out(/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v)?"<b>✓ Format sahi hai.</b> Bank code: "+v.slice(0,4):"<b>✗ Galat format.</b> IFSC 11 akshar ka hota hai — 4 akshar, phir 0, phir 6 akshar/ank.");
};
tools["pan-validator"]=async function(){
var v=val("name").trim().toUpperCase();var types={P:"Vyakti (Individual)",C:"Company",H:"HUF",F:"Firm",T:"Trust"};out(/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v)?"<b>✓ Format sahi hai.</b> Prakar: "+(types[v[3]]||"Anya"):"<b>✗ Galat format.</b> PAN aisa hota hai: ABCDE1234F");
};
tools["aadhaar-format-checker"]=async function(){
var v=val("name").replace(/\s/g,"");if(!/^\d{12}$/.test(v)){out("<b>✗</b> 12 ank daalein.");return}var d=[[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];var p=[[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];var c=0,rev=v.split("").reverse();for(var i=0;i<12;i++)c=d[c][p[i%8][+rev[i]]];out(c===0?"<b>✓ Checksum sahi hai</b> — format valid lagta hai.":"<b>✗ Checksum galat hai</b> — number dobara jaanchein.");
};
tools["gstin-validator"]=async function(){
var v=val("name").trim().toUpperCase();if(!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v)){out("<b>✗ Galat format.</b> GSTIN 15 akshar ka hota hai.");return}var chars="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",sum=0;for(var i=0;i<14;i++){var prod=chars.indexOf(v[i])*(i%2===0?1:2);sum+=Math.floor(prod/36)+(prod%36)}var check=chars[(36-(sum%36))%36];out(check===v[14]?"<b>✓ GSTIN valid hai</b> (checksum sahi). Rajya code: "+v.slice(0,2):"<b>✗ Checksum galat hai.</b>");
};
tools["mobile-number-validator"]=async function(){
var v=val("name").replace(/\D/g,"");if(v.length===12&&v.indexOf("91")===0)v=v.slice(2);if(v.length===11&&v[0]==="0")v=v.slice(1);out(/^[6-9]\d{9}$/.test(v)?"<b>✓ Sahi Indian mobile number hai.</b>":"<b>✗ Galat number.</b> 10 ank, 6-9 se shuru hona chahiye.");
};
tools["email-validator"]=async function(){
var v=val("name").trim();out(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)?"<b>✓ Email format sahi hai.</b>":"<b>✗ Galat email format.</b>");
};
tools["url-validator"]=async function(){
try{var u=new URL(val("name").trim());out("<b>✓ Sahi URL hai.</b>\nProtocol: "+u.protocol+"\nDomain: "+u.hostname)}catch(e){out("<b>✗ Galat URL.</b> https:// se shuru karein.")}
};
tools["calorie-calculator"]=async function(){
var w=num("amount"),h=num("rate"),a=num("years");if(!need(w>0&&h>0&&a>0,"Vajan, height, umar daalein.","Vajan, height, umar daalein."))return;var bmr=10*w+6.25*h-5*a+(val("type")==="m"?5:-161);out("<b>BMR:</b> "+TM.fmt(bmr)+" kcal/din\n<b>Halki activity par:</b> "+TM.fmt(bmr*1.375)+" kcal\n<b>Medium activity par:</b> "+TM.fmt(bmr*1.55)+" kcal");
};
tools["water-intake-calculator"]=async function(){
var w=num("amount");if(!need(w>0,"Vajan daalein.","Vajan daalein."))return;out("<b>Roz ka paani:</b> "+TM.fmt(w*0.033)+" litre (lagbhag "+Math.round(w*0.033/0.25)+" glass)");
};
tools["pregnancy-due-date"]=async function(){
var d=new Date(val("dob"));if(!need(!isNaN(d),"Date chunein.","Date chunein."))return;var due=new Date(d.getTime()+280*864e5);var weeks=Math.floor((new Date()-d)/(7*864e5));out("<b>Sambhavit delivery date:</b> "+due.toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})+"\n<b>Abhi:</b> lagbhag "+weeks+" hafte\n<small>Andaz hai — doctor ki salah hi antim hai.</small>");
};
tools["sleep-calculator"]=async function(){
var p=val("name").split(":");var wake=(+p[0]||6)*60+(+p[1]||0);var opts=[6,5,4].map(function(cycles){var t=wake-cycles*90-15;if(t<0)t+=1440;return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0")+" ("+(cycles*1.5)+" ghante neend)"});out("<b>In samay par soyein:</b>\n"+opts.join("\n"));
};
tools["love-calculator"]=async function(){
var s=(val("name")+val("buyer")).toLowerCase().replace(/[^a-z]/g,"");if(!need(s.length>1,"Dono naam daalein.","Dono naam daalein."))return;var hash=0;for(var i=0;i<s.length;i++)hash=(hash*31+s.charCodeAt(i))%1000;out("<b style='font-size:36px'>❤️ "+(40+hash%61)+"%</b>\n<small>Sirf manoranjan hai — asli rishta bharose se banta hai, number se nahi.</small>");
};
tools["numerology-calculator"]=async function(){
var map={a:1,b:2,c:3,d:4,e:5,f:6,g:7,h:8,i:9,j:1,k:2,l:3,m:4,n:5,o:6,p:7,q:8,r:9,s:1,t:2,u:3,v:4,w:5,x:6,y:7,z:8};var sum=val("name").toLowerCase().split("").reduce(function(acc,c){return acc+(map[c]||0)},0);while(sum>9)sum=String(sum).split("").reduce(function(a,c){return a+ +c},0);out("<b>Lucky number:</b> "+sum+"\n<small>Manoranjan ke liye hai, vaigyanik daava nahi.</small>");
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

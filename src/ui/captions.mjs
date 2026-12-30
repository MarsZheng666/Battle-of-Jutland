// Break long Chinese captions at natural boundaries. Each slice remains a
// literal part of the historical entry, including its punctuation.
export function captionSlices(text,budget){
 if(text.length<=budget)return [text]
 const phrases=text.match(/.*?[，。！？、；：](?!\d)|.+$/gu)||[text],out=[]
 let part=''
 for(const phrase of phrases){
   if(part&&(part.length+phrase.length>budget+2||/[。！？]$/u.test(part)&&part.length>=budget*.64)){
     out.push(part);part=''
   }
   part+=phrase
 }
 if(part)out.push(part)
 // Never isolate a short closing phrase when the preceding one has room.
 if(out.length>1&&out.at(-1).length<6&&out.at(-2).length<budget-1){
   const last=out.pop();out[out.length-1]+=last
 }
 return out
}
export function subtitlePage(slices,count,char){
 let i=0,total=slices[0].length
 while(i<slices.length-1&&Math.min(char,count-1)>=total)total+=slices[++i].length
 return i
}

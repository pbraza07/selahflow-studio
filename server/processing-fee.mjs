export function processingFeeRate(settings={}){
 const rate=settings?.processingFeeBps;
 return settings?.processingFeeEnabled===true&&Number.isInteger(rate)&&rate>0&&rate<=10000?rate:0;
}

export function processingFeeQuote(subtotalCents,rate){
 const feeCents=Math.round(subtotalCents*rate/10000);
 return {subtotalCents,feeCents,totalCents:subtotalCents+feeCents};
}

// Allocate from the running subtotal so the cart and saved payment reconcile to the cent.
export function allocateProcessingFee(lines,rate,amount){
 let subtotal=0,assigned=0;
 return lines.map(line=>{
  subtotal+=amount(line);
  const fee=processingFeeQuote(subtotal,rate).feeCents;
  const processingFeeCents=fee-assigned;
  assigned=fee;
  return {...line,processingFeeCents};
 });
}

export function bookingFee(discount,rate){
 if(!rate||discount.price<=0)return discount;
 const paymentLines=allocateProcessingFee(discount.paymentLines,rate,line=>Math.round(line.price*100)*line.qty)
  .map(line=>({...line,price:(Math.round(line.price*100)+line.processingFeeCents)/100}));
 const quote=processingFeeQuote(Math.round(discount.price*100),rate);
 return {...discount,price:quote.totalCents/100,paymentLines,processingFee:quote};
}

export function bookingCommissionBase(lines){
 return lines.filter(line=>line.type==='service').reduce((n,line)=>n+Math.round(Number(line.price)*100)*line.qty-(Number(line.processingFeeCents)||0),0);
}

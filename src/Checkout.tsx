import { useEffect, useRef, useState, type FormEvent } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { api, money, businessWhatsApp, type CartItem, type CheckoutLine, type Config } from "./types";
const usCities=["New York, NY","Los Angeles, CA","San Francisco, CA","Chicago, IL","Seattle, WA","Austin, TX","Boston, MA","Miami, FL","Denver, CO","Portland, OR","Washington, DC"];
const indiaCities=["Mumbai, Maharashtra","Pune, Maharashtra","Delhi","Bengaluru, Karnataka","Hyderabad, Telangana","Chennai, Tamil Nadu","Kolkata, West Bengal","Ahmedabad, Gujarat","Jaipur, Rajasthan","Surat, Gujarat","Lucknow, Uttar Pradesh"];
function PaymentForm({order,finish}:{order:string;finish:()=>void}){
  const stripe=useStripe(),elements=useElements();
  const [busy,setBusy]=useState(false);const [error,setError]=useState("");
  return <form onSubmit={async e=>{e.preventDefault();if(!stripe||!elements)return;setBusy(true);
    const result=await stripe.confirmPayment({elements,confirmParams:{return_url:location.origin+"/checkout?order="+order},redirect:"if_required"});
    if(result.error){setError(result.error.message||"Payment failed.");setBusy(false)}else finish();
  }}><PaymentElement/>{error&&<p role="alert" className="error">{error}</p>}<button className="primary full" disabled={!stripe||busy}>{busy?"Processing…":"Pay securely"}</button></form>
}
export default function Checkout({items,summary,total,config,complete,back,goHome}:{items:CartItem[];summary:CheckoutLine[];total:number;config:Config;complete:()=>void;back:()=>void;goHome:()=>void}){
  const [error,setError]=useState("");const [busy,setBusy]=useState(false);
  const [whatsappLink,setWhatsappLink]=useState("");
  const orderKey=useRef("");
  const [order,setOrder]=useState<{id:string;clientSecret?:string;total:number}|null>(null);
  const [done,setDone]=useState("");const [address,setAddress]=useState("");const [country,setCountry]=useState("India");
  const [returnId]=useState(()=>new URLSearchParams(location.search).get("order")||"");
  useEffect(()=>{if(!returnId)return;let live=true;
    api<{status:string}>("/order-status/"+returnId).then(r=>{if(live&&["paid","processing","shipped","delivered"].includes(r.status)){setDone(returnId);complete()}else if(live)setError("Payment is being verified. Refresh this page shortly.")}).catch(e=>{if(live)setError(e.message)});
    return()=>{live=false};
  },[returnId]);
  function finish(id:string){setDone(id);complete()}
  async function sendWhatsApp(form:HTMLFormElement){
    if(!form.reportValidity())return;
    const f=new FormData(form);
    let reference="";
    if(config.payment==="whatsapp"){
      setBusy(true);setError("");
      try{
        orderKey.current ||= crypto.randomUUID();
        const result=await api<{id:string}>("/checkout",{items,orderKey:orderKey.current,name:f.get("name"),phone:f.get("phone"),email:f.get("email"),
          street:f.get("street"),city:f.get("city"),zip:f.get("zip"),country:f.get("country")});
        reference=result.id;
      }catch(e){setError((e as Error).message);setBusy(false);return}
      setBusy(false);
    }
    const message=[
      "Hello Devi Jewellers, I would like to place this order.",
      ...(reference?["Order reference: "+reference]:[]),
      "",
      "Items:",
      ...summary.map((i,n)=>`${n+1}. ${i.name} - ${i.detail} x ${i.quantity} (${money(i.price*i.quantity)})`),
      "",
      "Total: "+money(total),
      "",
      "Customer: "+f.get("name"),
      "Mobile: "+f.get("phone"),
      ...(f.get("email")?["Email: "+f.get("email")]:[]),
      "Delivery address: "+[f.get("street"),f.get("city"),f.get("zip"),f.get("country")].join(", ")
    ].join("\n");
    const url="https://wa.me/"+businessWhatsApp()+"?text="+encodeURIComponent(message);
    setWhatsappLink(url);
    window.open(url,"_blank","noopener,noreferrer");
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(config.payment==="whatsapp"){void sendWhatsApp(e.currentTarget);return}setBusy(true);setError("");const f=new FormData(e.currentTarget);
    try{const r=await api<{id:string;total:number;clientSecret?:string;demo?:boolean}>("/checkout",{items,name:f.get("name"),email:f.get("email"),phone:f.get("phone"),address:[f.get("street"),f.get("city"),f.get("zip"),f.get("country")].join(", ")});
      if(r.demo)finish(r.id);else setOrder(r);
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  if(done)return <main id="main" className="narrow page confirmation"><span className="success-icon">✓</span><div className="eyebrow">Order received</div><h1>Thank you for your order</h1><p>Reference {done.slice(0,8).toUpperCase()}</p><p>{config.payment==="demo"?"This was a demo order. No payment was collected.":"Your payment has been submitted. Your order will be updated after verification."}</p><button className="primary" onClick={goHome}>Continue browsing</button></main>;
  if(!items.length&&!returnId)return <main className="narrow page"><h1>Your bag is empty</h1><button className="primary" onClick={goHome}>Browse jewellery</button></main>;
  return <main id="main" className="container page checkout-layout"><div>
    <button className="breadcrumb" onClick={back}>← Back to bag</button><h1>Guest checkout</h1><p>No sign-in or verification code is needed.</p>
    {error&&<p role="alert" className="error">{error}</p>}
    {order?.clientSecret&&config.publishableKey?<div className="panel"><h2>Payment</h2><Elements stripe={loadStripe(config.publishableKey)} options={{clientSecret:order.clientSecret}}><PaymentForm order={order.id} finish={()=>finish(order.id)}/></Elements></div>:
    !returnId&&<form className="checkout-form" onSubmit={submit} onChange={()=>{orderKey.current="";setWhatsappLink("")}}><h2>Contact details</h2>
      <label>Email address (optional)<input name="email" type="email" autoComplete="email"/></label>
      <label>Mobile number<input name="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" required/></label>
      <h2>Delivery address</h2>
      <label>Full name<input name="name" autoComplete="name" required/></label>
      <label>Street address<input name="street" autoComplete="street-address" required/></label>
      <label>City and state<input name="city" autoComplete="address-level2" list="city-options" value={address} onChange={e=>setAddress(e.target.value)} required/></label>
      <datalist id="city-options">{(country==="India"?indiaCities:usCities).map(c=><option key={c} value={c}/>)}</datalist>
      <label>{country==="India"?"PIN code":"ZIP code"}<input name="zip" autoComplete="postal-code" required/></label>
      <label>Country<select name="country" autoComplete="country-name" value={country} onChange={e=>{setCountry(e.target.value);setAddress("")}}><option>India</option><option>United States</option></select></label>
      {config.payment==="demo"&&<p className="demo-note">Demo checkout · No payment will be collected.</p>}
      {config.payment!=="whatsapp"&&<button className="primary full" disabled={busy}>{busy?"Submitting…":config.payment==="demo"?"Place demo order":"Continue to payment"}</button>}
      <button type="button" className={config.payment==="whatsapp"?"primary full":"secondary full"} disabled={busy} onClick={e=>{if(e.currentTarget.form)sendWhatsApp(e.currentTarget.form)}}>{busy?"Saving order…":"Send Order on WhatsApp"}</button>
      <p className="checkout-help">{config.payment==="whatsapp"?"Your order is recorded first. Then review the message and tap Send in WhatsApp.":"Opens WhatsApp with your items and delivery details. Review the message and tap Send to contact Devi Jewellers."}</p>
      {whatsappLink&&<p role="status">{config.payment==="whatsapp"?"Order recorded. ":""}If WhatsApp did not open, <a href={whatsappLink} target="_blank" rel="noreferrer">open your order message</a>.</p>}
    </form>}</div>
    <aside className="panel order-summary"><div className="eyebrow">Your order</div><h2>Order summary</h2><div className="spread"><span>Subtotal</span><span>{money(order?.total??total)}</span></div><div className="spread"><span>Standard delivery</span><span>Included</span></div><hr/><div className="spread"><strong>Total</strong><strong>{money(order?.total??total)}</strong></div><p>Prices are verified by the server when you continue.</p></aside>
  </main>
}

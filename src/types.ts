export type Variant={id:string;product_id:string;metal:string;gemstone:string;size:string;price:number;stock:number};
export type Product={metal_group?:string;audience?:string;new_arrival?:number;id:string;name:string;category:string;description:string;image:string;price:number;active:number;variants:Variant[]};
export type CartItem={id:string;quantity:number};
export type Order={phone?:string;id:string;email:string;name:string;address:string;total:number;status:string;payment:string;created:string;tracking:string;items:{name:string;detail:string;price:number;quantity:number}[]};
export type Config={payment:"demo"|"stripe"|"whatsapp";publishableKey:string|null};
export const money=(cents:number)=>new Intl.NumberFormat(import.meta.env.MODE==="supabase"?"en-IN":"en-US",{style:"currency",currency:import.meta.env.MODE==="supabase"?"INR":"USD",maximumFractionDigits:2}).format(cents/100);
export async function api<T>(path:string,body?:unknown,method?:string):Promise<T>{
  const r=await fetch("/api"+path,{method:method||(body===undefined?"GET":"POST"),headers:body===undefined?undefined:{"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
  const data=await r.json();
  if(!r.ok)throw Error(data.error||"Something went wrong. Please try again.");
  return data as T;
}

declare global {
  interface Window { DEVI_WHATSAPP_NUMBER?:string; __AUREL_STATIC__?:boolean; __AUREL_ASSETS__?:Record<string,string> }
}
export const asset=(path:string)=>window.__AUREL_ASSETS__?.[path]||path;
export const currentPath=()=>window.__AUREL_STATIC__?(location.hash.slice(1)||"/"):location.pathname;
export const routeUrl=(path:string)=>window.__AUREL_STATIC__?"#"+path:path;

export type CheckoutLine={name:string;detail:string;quantity:number;price:number};
export const businessWhatsApp=()=> (window.DEVI_WHATSAPP_NUMBER||"919620871150").replace(/[^0-9]/g,"");

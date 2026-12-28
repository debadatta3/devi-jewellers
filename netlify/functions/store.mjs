import {createStore,database} from "../../integrations/supabase-store.mjs";
const json=(statusCode,data)=>({statusCode,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify(data)});
export async function handler(event){
  const path=(event.path||"").split("/").filter(Boolean).pop();
  try{
    if(event.httpMethod==="GET"&&path==="config")return json(200,{payment:"whatsapp",publishableKey:null});
    if(event.httpMethod==="GET"&&path==="products")return json(200,await createStore(database()).catalog());
    if(event.httpMethod==="POST"&&path==="checkout"){
      let body;try{body=JSON.parse(event.body||"{}")}catch{return json(400,{error:"Invalid order details."})}
      return json(200,await createStore(database()).placeOrder(body));
    }
    return json(404,{error:"Not found."});
  }catch(e){
    if(e.status===400)return json(400,{error:e.message});
    return json(503,{error:"The store is currently unavailable. Please try again or contact Devi Jewellers."});
  }
}

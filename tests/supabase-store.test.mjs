import test from "node:test";
import assert from "node:assert/strict";
import {createStore} from "../integrations/supabase-store.mjs";

function fixture(){
 const product={id:"S001",name:"Silver Payal",metal:"Silver",audience:"Women",style:"Payal",price_paise:"249900",stock:10,
   image_path:"Silver/payal 1.jpg",new_arrival:true,description:"Sample"};
 const orders=new Map(),items=[],queries=[];
 const query=async(sql,args=[])=>{
  queries.push(sql);
  if(sql.startsWith("select *"))return {rows:[product]};
  if(sql.startsWith("select id, total_paise"))return {rows:orders.has(args[0])?[orders.get(args[0])]:[]};
  if(sql.startsWith("select id, name"))return {rows:args[0].includes(product.id)?[product]:[]};
  if(sql.startsWith("insert into devi_store.orders")){
   if(orders.has(args[0]))return {rows:[]};
   orders.set(args[0],{id:args[0],total_paise:args[8]});return {rows:[{id:args[0]}]};
  }
  if(sql.startsWith("insert into devi_store.order_items"))items.push(args);
  return {rows:[]};
 };
 return {db:{query,connect:async()=>({query,release(){}})},orders,items,queries};
}
test("catalog maps Supabase Storage images and INR prices",async()=>{
 const f=fixture(),products=await createStore(f.db,"https://example.supabase.co").catalog();
 assert.equal(products[0].price,249900);
 assert.equal(products[0].image,"https://example.supabase.co/storage/v1/object/public/jewellery-photos/Silver/payal%201.jpg");
});
test("checkout records a snapshot once and recalculates the total",async()=>{
 const f=fixture(),store=createStore(f.db);
 const input={orderKey:"11111111-1111-4111-8111-111111111111",name:"Test",email:"test@example.com",phone:"+919876543210",
   street:"26 Test Road",city:"Bengaluru",zip:"560047",country:"India",items:[{id:"sb-S001",quantity:2}]};
 const a=await store.placeOrder(input),b=await store.placeOrder(input);
 assert.equal(a.total,499800);assert.equal(b.id,a.id);
 assert.equal(f.items.length,1);assert.equal(f.orders.size,1);
 assert.ok(f.queries.includes("commit"));
});
test("unavailable items are rejected",async()=>{
 const f=fixture(),store=createStore(f.db);
 await assert.rejects(()=>store.placeOrder({orderKey:"11111111-1111-4111-8111-111111111111",name:"Test",email:"test@example.com",
  phone:"9876543210",street:"Road",city:"Bengaluru",zip:"560047",country:"India",items:[{id:"sb-S001",quantity:11}]}));
 assert.equal(f.orders.size,0);
});
test("guest checkout accepts an omitted email",async()=>{
 const f=fixture(),store=createStore(f.db);
 const result=await store.placeOrder({orderKey:"22222222-2222-4222-8222-222222222222",name:"Guest",
  phone:"9876543210",street:"Road",city:"Bengaluru",zip:"560047",country:"India",items:[{id:"sb-S001",quantity:1}]});
 assert.equal(result.recorded,true);
 assert.equal(f.orders.size,1);
});

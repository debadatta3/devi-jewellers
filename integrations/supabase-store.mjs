import pg from "pg";
const {Pool}=pg;
let pool;
export function database(){
  if(!process.env.SUPABASE_DB_URL)throw Error("Supabase database connection is not configured.");
  return pool ||= new Pool({connectionString:process.env.SUPABASE_DB_URL,max:2,connectionTimeoutMillis:8000,idleTimeoutMillis:10000});
}
function inputError(message){const e=Error(message);e.status=400;return e}
function photoUrl(row,base){
  if(row.image_path&&base){
    const path=row.image_path.split("/").map(encodeURIComponent).join("/");
    return base.replace(/\/$/,"")+"/storage/v1/object/public/jewellery-photos/"+path;
  }
  return row.image_url||"/images/solstice-ring.webp";
}
function product(row,base){
  const price=Number(row.price_paise);
  const category=row.style==="Ring"?"Rings":row.style;
  return {id:row.id,name:row.name,category,description:row.description||"",metal_group:row.metal,audience:row.audience,
    new_arrival:row.new_arrival?1:0,active:1,price,image:photoUrl(row,base),
    variants:[{id:"sb-"+row.id,product_id:row.id,metal:row.metal,gemstone:"None",size:"Standard",price,stock:row.stock}]};
}
export function createStore(db,storageBase=process.env.SUPABASE_URL||""){
  async function catalog(){
    const {rows}=await db.query("select * from devi_store.products where active = true order by created_at desc, id");
    return rows.map(r=>product(r,storageBase));
  }
  async function placeOrder(input){
    const fields=["name","phone","street","city","zip","country"];
    if(!input||!fields.every(k=>typeof input[k]==="string"&&input[k].trim()&&input[k].length<=500)||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.orderKey||"")||
      !Array.isArray(input.items)||!input.items.length||input.items.length>50)
      throw inputError("Complete the contact and delivery details.");
    const quantities=new Map();
    for(const item of input.items){
      if(!item||typeof item.id!=="string"||!item.id.startsWith("sb-")||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>10)
        throw inputError("Invalid cart item.");
      const id=item.id.slice(3);
      quantities.set(id,(quantities.get(id)||0)+item.quantity);
    }
    const client=await db.connect();
    try{
      await client.query("begin");
      const existing=await client.query("select id, total_paise from devi_store.orders where id = $1",[input.orderKey]);
      if(existing.rows.length){
        await client.query("commit");return {id:existing.rows[0].id,total:Number(existing.rows[0].total_paise),recorded:true};
      }
      const result=await client.query("select id, name, metal, style, price_paise, stock from devi_store.products where id = any($1::text[]) and active = true for share",[[...quantities.keys()]]);
      const byId=new Map(result.rows.map(r=>[r.id,r]));
      let total=0;const lines=[];
      for(const [id,quantity] of quantities){
        const p=byId.get(id),price=Number(p?.price_paise);
        if(!p||quantity>p.stock||quantity>10||!Number.isSafeInteger(price)||price<1)throw inputError("An item is unavailable. Please update your bag.");
        total+=price*quantity;lines.push({p,quantity,price});
      }
      if(!Number.isSafeInteger(total)||total<1)throw inputError("Invalid order total.");
      const insert=await client.query(
        "insert into devi_store.orders (id, customer_name, email, mobile, street, city, pin_code, country, total_paise) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (id) do nothing returning id",
        [input.orderKey,input.name,typeof input.email==="string"?input.email.slice(0,500):"",input.phone,input.street,input.city,input.zip,input.country,total]);
      if(!insert.rows.length){
        const prior=await client.query("select id, total_paise from devi_store.orders where id = $1",[input.orderKey]);
        await client.query("commit");return {id:prior.rows[0].id,total:Number(prior.rows[0].total_paise),recorded:true};
      }
      for(const {p,quantity,price} of lines)
        await client.query("insert into devi_store.order_items (order_id, product_id, product_name, metal, style, quantity, unit_price_paise) values ($1,$2,$3,$4,$5,$6,$7)",
          [input.orderKey,p.id,p.name,p.metal,p.style,quantity,price]);
      await client.query("commit");return {id:input.orderKey,total,recorded:true};
    }catch(e){await client.query("rollback");throw e}
    finally{client.release()}
  }
  return {catalog,placeOrder};
}

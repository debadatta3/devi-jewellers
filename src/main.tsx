import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";

import { createRoot } from "react-dom/client";

import { Icon } from "./icons";

import { Modal } from "./modal";

import { api, money, asset, currentPath, routeUrl, type Product, type Variant, type CartItem, type Config } from "./types";

import "./styles.css";


const Checkout=lazy(()=>import("./Checkout"));

class Boundary extends Component<{children:ReactNode},{failed:boolean}>{

  state={failed:false};

  static getDerivedStateFromError(){return {failed:true}}

  render(){return this.state.failed?<main className="narrow page"><h1>Something went wrong</h1><button className="primary" onClick={()=>location.reload()}>Reload page</button></main>:this.props.children}

}

// Add the business number in international digits to open a direct chat.
const whatsappNumber=(window.DEVI_WHATSAPP_NUMBER||"").replace(/[^0-9]/g,"");
const whatsappUrl="https://wa.me/"+whatsappNumber+"?text="+encodeURIComponent("Hello Devi Jewellers, I would like to enquire about your jewellery.");
function App(){

  const [products,setProducts]=useState<Product[]>([]);

  const [config,setConfig]=useState<Config>({payment:import.meta.env.MODE==="supabase"?"whatsapp":"demo",publishableKey:null});

  const [loading,setLoading]=useState(true);const [error,setError]=useState("");

  const [path,setPath]=useState(currentPath);

  const [cart,setCart]=useState<CartItem[]>(()=>{try{return JSON.parse(localStorage.getItem("aurel-cart")||"[]")}catch{return []}});

  const [saved,setSaved]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem("aurel-saved")||"[]")}catch{return []}});

  const [modal,setModal]=useState<""|"cart"|"search"|"saved"|"menu"|"share">("");
  const [shareProduct,setShareProduct]=useState<Product|null>(null);
  const [copyStatus,setCopyStatus]=useState("");

  const [filter,setFilter]=useState("All");
  const [group,setGroup]=useState("All");
  const [audience,setAudience]=useState("All");
  const [arrival,setArrival]=useState(false);const [query,setQuery]=useState("");

  const [notice,setNotice]=useState("");

  async function refresh(){try{setProducts(await api<Product[]>("/products"));setError("")}catch(e){setError((e as Error).message)}finally{setLoading(false)}}

  useEffect(()=>{void refresh();api<Config>("/config").then(setConfig).catch(()=>{});const pop=()=>setPath(currentPath());window.addEventListener("popstate",pop);window.addEventListener("hashchange",pop);return()=>{window.removeEventListener("popstate",pop);window.removeEventListener("hashchange",pop)}},[]);

  useEffect(()=>{localStorage.setItem("aurel-cart",JSON.stringify(cart))},[cart]);

  useEffect(()=>{localStorage.setItem("aurel-saved",JSON.stringify(saved))},[saved]);

  useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(""),2800);return()=>clearTimeout(t)},[notice]);

  function go(p:string){history.pushState({}, "",routeUrl(p));setPath(p);setModal("");window.scrollTo(0,0)}

  function browse(c="All"){
    setFilter(styles.includes(c)?c:"All");
    setGroup(["Gold","Silver"].includes(c)?c:"All");
    setAudience(["Women","Men","Kids"].includes(c)?c:"All");
    setArrival(c==="New arrivals");setModal("");if(path!=="/"){history.pushState({},"",routeUrl("/"));setPath("/")}setTimeout(()=>document.getElementById("collection")?.scrollIntoView({behavior:"smooth"}),30)}

  function add(id:string){setCart(old=>{const found=old.find(i=>i.id===id);return found?old.map(i=>i.id===id?{...i,quantity:Math.min(10,i.quantity+1)}:i):[...old,{id,quantity:1}]});setModal("cart")}

  function quantity(id:string,q:number){setCart(old=>old.map(i=>i.id===id?{...i,quantity:Math.min(10,q)}:i).filter(i=>i.quantity>0))}

  function share(p:Product){setShareProduct(p);setCopyStatus("");setModal("share")}
  function productUrl(p:Product){
    const route="/products/"+encodeURIComponent(p.id);
    return window.__AUREL_STATIC__?location.origin+location.pathname+"#"+route:location.origin+route;
  }
  function heart(id:string){setSaved(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);setNotice(saved.includes(id)?"Removed from your wishlist":"Saved to your wishlist")}

  const variants=useMemo(()=>new Map(products.flatMap(p=>p.variants.map(v=>[v.id,{v,p}] as const))),[products]);

  const lines=cart.flatMap(i=>{const item=variants.get(i.id);return item?[{...i,...item}]:[]});

  const total=lines.reduce((s,i)=>s+i.v.price*i.quantity,0);

  const count=lines.reduce((s,i)=>s+i.quantity,0);

  const product=path.startsWith("/products/")?products.find(p=>p.id===decodeURIComponent(path.slice(10))):undefined;

  const styles=useMemo(()=>Array.from(new Set(products.map(p=>p.category).filter(Boolean))).sort((a,b)=>a.localeCompare(b)),[products]);
  const filtered=products.filter(p=>
    (group==="All"||p.metal_group===group) &&
    (audience==="All"||p.audience===audience) &&
    (!arrival||!!p.new_arrival) &&
    (filter==="All"||p.category===filter||(filter==="Ring"&&p.category==="Rings")||(filter==="Rings"&&p.category==="Ring"))
  );

  function card(p:Product){return <article className="product-card" key={p.id}>

    <div className="card-image"><button className="image-link" onClick={()=>go("/products/"+p.id)} aria-label={"View "+p.name}><img src={asset(p.image)} alt={p.name+" jewellery studio view"} loading="lazy"/></button>

      <button className={"heart-button "+(saved.includes(p.id)?"is-saved":"")} aria-label={(saved.includes(p.id)?"Remove ":"Save ")+p.name} aria-pressed={saved.includes(p.id)} onClick={()=>heart(p.id)}><Icon name="heart" size={19}/></button>

    </div>

    <div className="card-info"><div className="card-title"><button onClick={()=>go("/products/"+p.id)}>{p.name}</button><span>{money(Math.min(...p.variants.map(v=>v.price)))}</span></div>

      <p>{p.category} · {new Set(p.variants.map(v=>v.metal)).size} finishes</p>

      <div className="swatches" aria-label="Available metal finishes">
        {import.meta.env.MODE==="supabase"?<i className={p.metal_group==="Silver"?"silver":"gold"}/>:<><i className="gold"/><i className="silver"/><i className="rose"/></>}
      </div>

    </div></article>}

  return <>

    <a className="skip" href="#main">Skip to content</a>

    <div className="announcement"><Icon name="sparkle" size={14}/> <span>{window.__AUREL_STATIC__?"Preview store · Demo checkout":"Complimentary standard delivery on every order"}</span></div>

    <header className="header"><div className="nav-wrap">

      <button className="icon-button mobile-menu" onClick={()=>setModal("menu")} aria-label="Open menu"><Icon name="menu"/></button>

      <a className="brand devi-brand" href={routeUrl("/")} onClick={e=>{e.preventDefault();go("/")}}>
        <img src={asset("/images/devi-logo.webp")} alt="Devi Jewellers logo"/><span>DEVI <small>JEWELLERS</small></span>
      </a>
      <nav className="desktop-nav" aria-label="Main navigation">
        {["Shop all","Gold","Silver","Women","Men","Kids","New arrivals"].map(c=><button key={c} onClick={()=>browse(c==="Shop all"?"All":c)}>{c}</button>)}
      </nav>
      <div className="nav-tools"><button className="icon-button" onClick={()=>{setQuery("");setModal("search")}} aria-label="Search"><Icon name="search"/></button>

        <button className="icon-button wishlist-nav" onClick={()=>setModal("saved")} aria-label="Wishlist"><Icon name="heart"/></button>

        <button className="bag-button" onClick={()=>setModal("cart")} aria-label={"Shopping bag, "+count+" items"}><Icon name="bag"/><span className="bag-count">{count}</span></button>

      </div>

    </div></header>

    {path==="/"&&<main id="main">

      <section className="hero"><div className="hero-art" aria-hidden="true"><img src={asset("/images/hero-ring.webp")} alt="" fetchPriority="high"/></div>

        <div className="hero-content"><div className="eyebrow hero-label"><span/> THE DEVI COLLECTION</div>

          <h1>Devi Jewellers<br/><em>fine jewellery.</em></h1>

          <p>Considered pieces for everyday moments. Discover jewellery made to become part of your story.</p>

          <div className="hero-actions"><button className="light-button" onClick={()=>browse()}>Explore the collection <Icon name="arrow" size={19}/></button>

            <button className="hero-link" onClick={()=>browse("Rings")}>Shop rings <Icon name="arrow" size={17}/></button></div>

        </div>

      </section>

      <section className="trust-strip" aria-label="Shopping information">

        {[["diamond","Considered materials","Explore metal and finish details"],["box","Gift-ready presentation","Thoughtfully packaged pieces"],["truck","Complimentary delivery","Standard shipping included"]].map(([icon,title,sub])=><div className="trust-item" key={title}><span className="trust-icon"><Icon name={icon} size={26}/></span><div><strong>{title}</strong><small>{sub}</small></div></div>)}

      </section>

      <section id="collection" className="collection container">

        <div className="collection-heading"><div><div className="eyebrow"><span className="gold-line"/> THE COLLECTION</div><h2>The signature edit</h2><p>Timeless forms, refined finishes. Find your next favourite.</p></div>

          <span className="collection-count">{filtered.length} pieces</span></div>

        <div className="category-filters" aria-label="Filter collection">
          <div className="filter-row"><strong>Collection</strong>{["All","Gold","Silver"].map(c=><button key={c} aria-pressed={group===c} className={group===c?"selected":""} onClick={()=>setGroup(c)}>{c}</button>)}
            <button aria-pressed={arrival} className={arrival?"selected":""} onClick={()=>setArrival(!arrival)}>New arrivals</button></div>
          <div className="filter-row"><strong>For</strong>{["All","Women","Men","Kids"].map(c=><button key={c} aria-pressed={audience===c} className={audience===c?"selected":""} onClick={()=>setAudience(c)}>{c}</button>)}</div>
          <div className="filter-row"><strong>Style</strong>{["All",...styles].map(c=><button key={c} aria-pressed={filter===c} className={filter===c?"selected":""} onClick={()=>setFilter(c)}>{c}</button>)}</div>
        </div>
        {loading?<div className="grid">{[1,2,3,4].map(i=><div className="skeleton" key={i}/>)}</div>:error?<div role="alert">{error} <button onClick={()=>void refresh()}>Retry</button></div>:<div className="grid">{filtered.length?filtered.map(card):<p>No pieces match these filters. <button className="text-link" onClick={()=>{setGroup("All");setAudience("All");setFilter("All");setArrival(false)}}>Clear filters</button></p>}</div>}

      </section>

    </main>}

    {path.startsWith("/products/")&&<main id="main" className="container page">{loading?<p>Loading product…</p>:product?<ProductDetail key={product.id} product={product} add={add} share={()=>share(product)} back={()=>browse(product.category)} saved={saved.includes(product.id)} heart={()=>heart(product.id)}/>:<><h1>Piece not found</h1><button className="secondary" onClick={()=>browse()}>Browse collection</button></>}</main>}

    {path==="/checkout"&&<Suspense fallback={<p className="container page">Loading checkout…</p>}><Checkout items={cart} summary={lines.map(i=>({name:i.p.name,detail:[i.v.metal,i.v.gemstone,i.v.size].join(" / "),quantity:i.quantity,price:i.v.price}))} total={total} config={config} complete={()=>setCart([])} back={()=>setModal("cart")} goHome={()=>go("/")}/></Suspense>}

    {path.startsWith("/account")&&<main id="main" className="narrow page"><h1>Shop as a guest</h1><p>No account is needed to save pieces on this device or place an order.</p><button className="primary" onClick={()=>go("/")}>Browse jewellery</button></main>}

    {modal==="cart"&&<Modal title="Your shopping bag" drawer onClose={()=>setModal("")}>

      {!lines.length?<div className="empty"><Icon name="bag" size={38}/><h3>Your bag is empty</h3><p>Explore the collection to find your first piece.</p><button className="primary" onClick={()=>browse()}>Explore collection</button></div>:<>

        <div className="cart-lines">{lines.map(i=><div className="cart-line" key={i.id}><img src={asset(i.p.image)} alt=""/><div><strong>{i.p.name}</strong><p>{i.v.metal} · {i.v.gemstone} · {i.v.size}</p><b>{money(i.v.price*i.quantity)}</b>

          <div className="quantity"><button onClick={()=>quantity(i.id,i.quantity-1)} aria-label="Decrease quantity">−</button><span>{i.quantity}</span><button onClick={()=>quantity(i.id,i.quantity+1)} aria-label="Increase quantity">+</button></div></div>

          <button className="remove" onClick={()=>quantity(i.id,0)} aria-label={"Remove "+i.p.name}><Icon name="close" size={17}/></button></div>)}</div>

        <div className="cart-footer"><div className="spread"><strong>Subtotal</strong><strong>{money(total)}</strong></div><p>Standard delivery included. Final totals confirmed at checkout.</p>

        <button className="primary full" onClick={()=>go("/checkout")}>Continue to checkout <Icon name="arrow" size={18}/></button></div></>}

    </Modal>}

    {modal==="share"&&shareProduct&&<Modal title="Share this jewellery" onClose={()=>setModal("")}>
      <p>{shareProduct.name}</p>
      <label>Product link<input readOnly value={productUrl(shareProduct)} onFocus={e=>e.target.select()}/></label>
      <div className="share-actions">
        <button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(productUrl(shareProduct));setCopyStatus("Link copied.")}catch{setCopyStatus("Select the link above to copy it.")}}}>Copy link</button>
        <a className="secondary" href={"https://wa.me/?text="+encodeURIComponent(shareProduct.name+" "+productUrl(shareProduct))} target="_blank" rel="noreferrer">Share on WhatsApp</a>
      </div>
      {typeof navigator.share==="function"&&<button className="text-link" onClick={()=>void navigator.share({title:shareProduct.name,url:productUrl(shareProduct)}).catch(()=>{})}>More sharing options</button>}
      <p role="status">{copyStatus}</p>
    </Modal>}
    {modal==="search"&&<Modal title="Search jewellery" onClose={()=>setModal("")}><label className="search-label">Search the collection<input autoFocus placeholder="Try rings or gold" value={query} onChange={e=>setQuery(e.target.value)}/></label>

      <div className="search-results">{products.filter(p=>(p.name+" "+p.category+" "+p.variants.map(v=>v.metal).join(" ")).toLowerCase().includes(query.toLowerCase())).map(p=><button key={p.id} onClick={()=>go("/products/"+p.id)}><img src={asset(p.image)} alt=""/><span>{p.name}</span><Icon name="chevron" size={16}/></button>)}

      {!products.some(p=>(p.name+" "+p.category+" "+p.variants.map(v=>v.metal).join(" ")).toLowerCase().includes(query.toLowerCase()))&&<p>No matching pieces.</p>}</div></Modal>}

    {modal==="saved"&&<Modal title="Your wishlist" onClose={()=>setModal("")}><div className="search-results">{products.filter(p=>saved.includes(p.id)).map(p=><button key={p.id} onClick={()=>go("/products/"+p.id)}><img src={asset(p.image)} alt=""/><span>{p.name}</span><Icon name="chevron" size={16}/></button>)}</div>{!saved.length&&<p>Save pieces using the heart on any product.</p>}</Modal>}

    {modal==="menu"&&<Modal title="Browse" onClose={()=>setModal("")}><div className="mobile-links">{["All","Gold","Silver","Women","Men","Kids","New arrivals",...styles].map(c=><button key={c} onClick={()=>browse(c)}>{c}</button>)}<button onClick={()=>setModal("saved")}>Wishlist</button></div></Modal>}

    <footer className="footer">
      <div className="container">
        <section className="contact-section" aria-labelledby="contact-title">
          <div className="contact-intro"><div className="eyebrow">DEVI JEWELLERS</div>
            <h2 id="contact-title">Contact us</h2>
            <p>We would love to hear from you! <span aria-label="love">❤️</span></p>
            <p>For jewellery enquiries, product details, orders, or assistance, feel free to connect with us through any of the following channels.</p>
          </div>
          <div className="contact-grid">
            <div><h3>Email</h3><a href="mailto:devijewellersm22@gmail.com">devijewellersm22@gmail.com</a></div>
            <div><h3>WhatsApp – Direct Contact</h3>
              <p>Milan · <a href="https://wa.me/919620871150" target="_blank" rel="noreferrer">+91 96208 71150</a></p>
              <p>Preeti · <a href="https://wa.me/919620870997" target="_blank" rel="noreferrer">+91 96208 70997</a></p>
              <a className="contact-action" href="https://wa.me/919620871150" target="_blank" rel="noreferrer">Chat with Us on WhatsApp ↗</a>
            </div>
            <div><h3>Join Our WhatsApp Community</h3>
              <p>Stay updated with our latest jewellery collections, new arrivals, exclusive offers and updates.</p>
              <a className="contact-action" href="https://chat.whatsapp.com/JFgIUhcVSdtBs5MiU3fIe1" target="_blank" rel="noreferrer">Join the community ↗</a>
            </div>
            <div><h3>Follow Us on Instagram</h3>
              <p>Discover our latest Gold &amp; 925 Sterling Silver Jewellery collections.</p>
              <a className="contact-action" href="https://www.instagram.com/devi925jewels/" target="_blank" rel="noreferrer">@devi925jewels ↗</a>
            </div>
            <div><h3>Our Address</h3>
              <address>Devi Jewellers<br/>#26, Ejipura 20th C Cross,<br/>Bengaluru, Karnataka – 560047.</address>
            </div>
          </div>
        </section>
        <div className="footer-bottom"><div><div className="footer-brand">DEVI JEWELLERS</div><p>Elegance ✦ Purity ✦ Trust</p></div>
          <div><button onClick={()=>browse()}>Collection</button></div>
        </div>
        <p className="footer-thanks">Thank you for choosing us. We look forward to serving you!</p>
      </div>
    </footer>

    <a className="whatsapp-float" href={whatsappUrl} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 11.7a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.4-4.7a8.5 8.5 0 1 1 16.1-4.1Z"/><path d="M8 8c.3-.5.8-.5 1.1 0l1 2c.2.4-.1.8-.6 1.2 1 1.7 2 2.6 3.7 3.2.4-.5.8-1 1.2-.8l2 .9c.5.3.5.8.1 1.3-1 1.4-2.8 1.4-4.6.5-2.6-1.2-4.6-3.1-5.5-5.4C6 9.5 7.1 8.4 8 8Z"/></svg>
      <span>WhatsApp</span></a>
    <div className="toast" role="status" aria-live="polite">{notice}</div>

  </>

}

function ProductDetail({product:p,add,share,back,saved,heart}:{product:Product;add:(id:string)=>void;share:()=>void;back:()=>void;saved:boolean;heart:()=>void}){

  const [metal,setMetal]=useState(p.variants[0]?.metal||"");

  const [size,setSize]=useState(p.variants[0]?.size||"");

  const [gem,setGem]=useState(p.variants[0]?.gemstone||"");

  const [zoom,setZoom]=useState(false);const [guide,setGuide]=useState(false);

  const [view,setView]=useState(0);

  const gallery=import.meta.env.MODE==="supabase"?[p.image]:[p.image,p.image.replace(".webp","-detail.webp")];

  const metals=[...new Set(p.variants.map(v=>v.metal))],sizes=[...new Set(p.variants.map(v=>v.size))];

  const gems=[...new Set(p.variants.map(v=>v.gemstone))];

  const v:Variant|undefined=p.variants.find(x=>x.metal===metal&&x.size===size&&x.gemstone===gem);

  return <><button className="breadcrumb" onClick={back}>Collection / {p.category}</button>

    <div className="detail-grid"><div className="gallery"><div className="detail-image"><button onClick={()=>setZoom(true)} aria-label="Enlarge product image"><img src={asset(gallery[view])} alt={p.name+" studio view "+(view+1)}/><span><Icon name="zoom"/></span></button></div>

      <div className="gallery-thumbs">{gallery.map((src,i)=><button key={src} className={view===i?"active":""} aria-label={"View image "+(i+1)} aria-pressed={view===i} onClick={()=>setView(i)}><img src={asset(src)} alt=""/></button>)}</div></div>

    <div className="detail-copy"><div className="eyebrow">{p.category} · DEVI JEWELLERS</div><h1>{p.name}</h1><div className="detail-price">{money(v?.price||p.price)}</div><p>{p.description}</p>

      <fieldset><legend>Finish <span>{metal}</span></legend><div className="option-row">{metals.map(m=><button key={m} className={m===metal?"selected":""} aria-pressed={m===metal} onClick={()=>setMetal(m)}>{m}</button>)}</div></fieldset>

      {gems.length>1&&<fieldset><legend>Gemstone <span>{gem}</span></legend><div className="option-row">{gems.map(g=><button key={g} className={g===gem?"selected":""} aria-pressed={g===gem} onClick={()=>setGem(g)}>{g}</button>)}</div></fieldset>}

      <fieldset><legend>Size <span>{size}</span></legend><div className="option-row">{sizes.map(s=><button key={s} className={s===size?"selected":""} aria-pressed={s===size} onClick={()=>setSize(s)}>{s}</button>)}</div></fieldset>

      <button className="text-link" onClick={()=>setGuide(true)}>Size guide</button>

      <div className="actions"><button className="primary grow" disabled={!v||v.stock===0} onClick={()=>v&&add(v.id)}>{v?.stock?"Add to bag":"Unavailable"} <Icon name="bag" size={19}/></button><button className="secondary" onClick={heart} aria-label="Toggle wishlist" aria-pressed={saved}><Icon name="heart"/></button></div>

      <button className="text-link share-trigger" onClick={share}>Share this piece</button>
      <div className="detail-accordions"><details open><summary>Materials & finish</summary><p>{metal}. Check the selected finish and size before ordering.</p></details>

      <details><summary>Delivery & returns</summary><p>Standard delivery is included in this demonstration. Configure your actual delivery and returns policy before launch.</p></details>

      <details><summary>Care & authenticity</summary><p>Store pieces separately in a dry place. Authenticity documentation should be supplied by the jeweller for each applicable piece.</p></details></div>

    </div></div>

    {zoom&&<Modal title={p.name} onClose={()=>setZoom(false)}><img className="zoom-image" src={asset(gallery[view])} alt={p.name}/></Modal>}

    {guide&&<Modal title="Jewellery size guide" onClose={()=>setGuide(false)}><p>For rings, measure the inside diameter of a well-fitting ring. US sizes 5–9 correspond approximately to 15.7, 16.5, 17.3, 18.1 and 18.9 mm.</p><p>Necklace lengths are measured end to end. Hoop sizes refer to the selected product size.</p></Modal>}

  </>

}

createRoot(document.getElementById("root")!).render(<Boundary><App/></Boundary>);


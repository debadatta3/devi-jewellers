import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icons";
export function Modal({title,onClose,children,drawer=false}:{title:string;onClose:()=>void;children:ReactNode;drawer?:boolean}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=ref.current;d?.showModal();return()=>d?.close()},[]);
  return <dialog ref={ref} className={drawer?"modal drawer":"modal"} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose()}} aria-label={title}>
    <div className="modal-inner"><div className="modal-head"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>{children}</div>
  </dialog>;
}

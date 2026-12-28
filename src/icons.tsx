import type { ReactNode } from "react";
const paths: Record<string,ReactNode> = {
  diamond:<><path d="M3 8l4-5h10l4 5-9 13L3 8Z"/><path d="M3 8h18M7 3l5 18 5-18M7 8l5-5 5 5"/></>,
  search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  bag:<><path d="M4 8h16l1 13H3L4 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></>,
  heart:<path d="M20.8 8.3c0 4.6-8.8 10.7-8.8 10.7S3.2 12.9 3.2 8.3a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"/>,
  arrow:<><path d="M3 12h17M14 6l6 6-6 6"/></>,
  truck:<><path d="M2 5h12v12H2zM14 9h4l4 4v4h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
  shield:<><path d="M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6l-9-4Z"/><path d="m8 12 3 3 5-6"/></>,
  box:<><path d="m3 7 9-5 9 5v11l-9 5-9-5V7Z"/><path d="m3 7 9 5 9-5M12 12v11M8 4l9 5"/></>,
  close:<path d="m5 5 14 14M19 5 5 19"/>,
  menu:<path d="M3 6h18M3 12h18M3 18h18"/>,
  chevron:<path d="m9 5 7 7-7 7"/>,
  check:<path d="m4 12 5 5L20 6"/>,
  zoom:<><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></>,
  sparkle:<><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/></>,
};
export function Icon({name,size=22}:{name:string;size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

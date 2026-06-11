"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, PlusCircle, FileText, Users, UserCheck, UserPlus, Menu, X } from "lucide-react";
import { useState } from "react";

const nav = [
  { href:"/",          label:"Dashboard",  icon:LayoutDashboard },
  { href:"/new-note",  label:"New Note",   icon:PlusCircle },
  { href:"/notes",     label:"All Notes",  icon:FileText },
  { href:"/admit",     label:"Admit",      icon:UserPlus },
  { href:"/patients",  label:"Patients",   icon:Users },
  { href:"/nurses",    label:"Nurses",     icon:UserCheck },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = nav.map(({ href, label, icon: Icon }) => (
    <Link key={href} href={href} className={`nav-item ${pathname===href?"active":""}`} onClick={()=>setOpen(false)}>
      <Icon size={17}/>{label}
    </Link>
  ));

  const inner = (
    <>
      <div className="sidebar-logo">
        <h1>Nurse<span>Note</span></h1>
        <div className="sidebar-sub">Clinical Documentation AI</div>
      </div>
      <nav style={{ marginTop:8, flex:1 }}>{links}</nav>
      <div style={{ padding:"14px 16px", borderTop:"1px solid rgba(255,255,255,0.08)", fontSize:11, color:"rgba(255,255,255,0.3)" }}>
        Groq + Sarvam AI
      </div>
    </>
  );

  return (
    <>
      <div className="topbar">
        <button className="menu-btn" onClick={()=>setOpen(true)}><Menu size={22}/></button>
        <h1>Nurse<span>Note</span></h1>
      </div>
      <div className={`overlay ${open?"show":""}`} onClick={()=>setOpen(false)}/>
      <div className={`sidebar ${open?"open":""}`} style={{ display:"flex", flexDirection:"column" }}>
        <div className="mobile-close" style={{ justifyContent: "flex-end", padding: "10px 10px 0" }}>
          <button className="menu-btn" style={{display:"block"}} onClick={()=>setOpen(false)}><X size={20}/></button>
        </div>
        {inner}
      </div>
    </>
  );
}
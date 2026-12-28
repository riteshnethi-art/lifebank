"use client";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, Bell, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./logo";
import { useSession } from "./session-provider";

export function SiteHeader() {
  const pathname = usePathname();
  const { user, unread, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const [scrolled, setScrolled] = useState(false);
  if (menuPath !== pathname) { setMenuPath(pathname); setOpen(false); }
  const home = pathname === "/";
  const inverse = home && !scrolled && !open;
  useEffect(() => { const listener = () => setScrolled(window.scrollY > 32); listener(); window.addEventListener("scroll", listener, { passive: true }); return () => window.removeEventListener("scroll", listener); }, []);
  const links = [{ href: "/search", label: "Find donors" }, { href: "/requests", label: "Requests" }, ...(user ? [{ href: "/dashboard", label: "Dashboard" }, { href: "/profile", label: "Donor profile" }] : [{ href: "/#how-it-works", label: "How it works" }]), ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : [])];
  return <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${inverse ? "bg-transparent text-white" : "border-b border-[#2b1c1c]/10 bg-[#f8f3eb]/95 text-[#2b2220] backdrop-blur-xl"}`}>
    <div className="container-shell flex h-[76px] items-center justify-between gap-5">
      <Logo inverse={inverse}/>
      <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">{links.map((link) => <Link key={link.href} href={link.href} className={`text-sm font-medium transition-opacity hover:opacity-55 ${pathname === link.href ? "underline underline-offset-8" : ""}`}>{link.label}</Link>)}</nav>
      <div className="hidden items-center gap-3 sm:flex">
        {user ? <><Link href="/dashboard#notifications" aria-label={`${unread} unread notifications`} className={`relative grid h-10 w-10 place-items-center rounded-full border ${inverse ? "border-white/25" : "border-[#2b2220]/15"}`}><Bell className="h-4 w-4"/>{unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#df3b36] px-1 text-[10px] font-bold text-white">{unread}</span>}</Link><button onClick={() => void signOut()} className={`text-sm ${inverse ? "text-white/75" : "text-[#6f5e57]"}`}>Sign out</button><Link href="/requests/new" className="btn-primary !min-h-10 !px-4">Request blood <ArrowUpRight className="h-4 w-4"/></Link></> : <><Link href="/login" className="px-3 text-sm font-medium">Sign in</Link><Link href="/register" className={inverse ? "btn-light !min-h-10 !px-4" : "btn-primary !min-h-10 !px-4"}>Join the network <ArrowUpRight className="h-4 w-4"/></Link></>}
      </div>
      <button className={`grid h-10 w-10 place-items-center rounded-full border sm:hidden ${inverse ? "border-white/25" : "border-black/15"}`} onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"}>{open ? <X className="h-5 w-5"/> : <Menu className="h-5 w-5"/>}</button>
    </div>
    <AnimatePresence>{open && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-t border-black/10 bg-[#f8f3eb] text-[#2b2220] sm:hidden"><nav className="container-shell flex flex-col py-5">{links.map((link, index) => <motion.div key={link.href} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * .04 }}><Link href={link.href} className="border-b border-black/10 py-4 text-lg">{link.label}</Link></motion.div>)}{user ? <button className="py-4 text-left text-lg" onClick={() => void signOut()}>Sign out</button> : <div className="flex gap-3 pt-5"><Link href="/login" className="btn-secondary flex-1">Sign in</Link><Link href="/register" className="btn-primary flex-1">Register</Link></div>}</nav></motion.div>}</AnimatePresence>
  </header>;
}

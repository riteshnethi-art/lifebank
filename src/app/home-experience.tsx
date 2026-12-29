"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArrowRight, ArrowUpRight, BellRing, Check, ChevronRight, LockKeyhole, MapPin, Search, ShieldCheck, Siren, UserCheck } from "lucide-react";
import { BLOOD_GROUPS, RBC_COMPATIBILITY, type BloodGroup } from "@/lib/domain/blood";
import type { RequestDto } from "@/lib/types";
import { DropMark } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { MedicalDisclaimer } from "@/components/disclaimer";

export type PublicStats = { registeredDonors: number; eligibleAvailableDonors: number; openRequests: number; acceptedPledges: number; byGroup: { bloodGroup: BloodGroup; value: number }[]; recentRequests: Pick<RequestDto, "id" | "bloodGroup" | "unitsNeeded" | "acceptedUnits" | "hospitalName" | "city" | "urgency" | "createdAt">[] };

function HeroSearch() {
  const router = useRouter();
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [city, setCity] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [error, setError] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!city.trim() && !pinCode) { setError("Add a city or PIN code to begin."); return; }
    const params = new URLSearchParams({ bloodGroup, compatible: "true" });
    if (city.trim()) params.set("city", city.trim());
    if (pinCode) params.set("pinCode", pinCode);
    router.push(`/search?${params}`);
  }
  return <form onSubmit={submit} className="rounded-[1.6rem] border border-white/15 bg-white/[0.075] p-3 backdrop-blur-xl sm:p-4" aria-label="Quick donor search">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-[.8fr_1.2fr_1fr_auto]">
      <label><span className="mb-2 block text-[10px] font-bold uppercase tracking-[.14em] text-white/55">Blood needed</span><select value={bloodGroup} onChange={(e) => { setBloodGroup(e.target.value as BloodGroup); setError(""); }} className="h-12 w-full rounded-xl border border-white/15 bg-[#3a2326] px-3 text-sm text-white outline-none focus:border-white/45">{BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}</select></label>
      <label><span className="mb-2 block text-[10px] font-bold uppercase tracking-[.14em] text-white/55">City</span><input value={city} onChange={(e) => { setCity(e.target.value); setError(""); }} placeholder="e.g. Mumbai" className="h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-white/45"/></label>
      <label><span className="mb-2 block text-[10px] font-bold uppercase tracking-[.14em] text-white/55">or PIN code</span><input value={pinCode} onChange={(e) => { setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }} inputMode="numeric" placeholder="6 digits" className="h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-white/45"/></label>
      <button className="btn-primary mt-auto h-12 w-full !rounded-xl"><Search className="h-4 w-4"/><span>Search</span></button>
    </div>{error && <p role="alert" className="mt-2 px-1 text-xs text-[#ffb9ae]">{error}</p>}<p className="mt-3 px-1 text-[11px] text-white/45">Compatible groups included · Contact details stay private until acceptance</p>
  </form>;
}

function OrbitGroup({ group, index, progress, radius }: { group: BloodGroup; index: number; progress: MotionValue<number>; radius: number }) {
  const angle = (index / 8) * Math.PI * 2 - Math.PI / 2;
  const startX = ((index % 4) - 1.5) * (radius * .63);
  const startY = (Math.floor(index / 4) - .5) * (radius * .85);
  const endX = Math.cos(angle) * radius;
  const endY = Math.sin(angle) * radius;
  const x = useTransform(progress, [0, .75], [startX, endX]);
  const y = useTransform(progress, [0, .75], [startY, endY]);
  const rotate = useTransform(progress, [0, .75], [(index - 4) * 7, 0]);
  const scale = useTransform(progress, [0, .45, .8], [.78, .9, 1]);
  return <motion.div style={{ x, y, rotate, scale }} className="absolute left-1/2 top-1/2 -ml-8 -mt-8 grid h-16 w-16 place-items-center rounded-full border border-[#f8e7da]/25 bg-[#f7eee3] text-lg font-semibold text-[#4c2426] shadow-[0_15px_45px_rgba(0,0,0,.2)]">{group}</motion.div>;
}

function CompatibilityScene() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const staticProgress = useMotionValue(1);
  const [radius, setRadius] = useState(180);
  useEffect(() => { const resize = () => setRadius(Math.min(190, window.innerWidth * .31)); resize(); window.addEventListener("resize", resize); return () => window.removeEventListener("resize", resize); }, []);
  const centerScale = useTransform(progress, [0, .65], [.5, 1]);
  const copyOpacity = useTransform(progress, [.1, .4], [0, 1]);
  return <section ref={ref} className={`relative ${reduced ? "h-auto min-h-[500px] sm:min-h-[600px]" : "h-[120svh] sm:h-[150vh]"} bg-[#31191e] text-[#f7eee3]`}><div className="sticky top-0 flex h-screen items-center overflow-hidden"><div className="grain"/><div className="container-shell grid items-center gap-10 lg:grid-cols-[.8fr_1.2fr]"><motion.div style={reduced ? undefined : { opacity: copyOpacity }} className="relative z-10"><p className="eyebrow !text-[#e99587]">Compatibility, not guesswork</p><h2 className="display mt-5 text-[clamp(2.8rem,5vw,5.2rem)] leading-[.96]">Eight groups.<br/><em className="font-normal text-[#e99587]">One exact matrix.</em></h2><p className="mt-6 max-w-md text-sm leading-7 text-[#cbb9b5]">For an AB+ recipient, every red-cell group can be a match. Other recipients have fewer safe options. LifeBank applies the exact RBC rules before a donor is searched, notified, or allowed to accept.</p><Link href="#compatibility" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-white">Explore your group <ArrowRight className="h-4 w-4"/></Link></motion.div><div className="relative mx-auto h-[480px] w-full max-w-[560px]" aria-label="All eight blood groups converge around an AB positive recipient"><div className="absolute left-1/2 top-1/2 h-[370px] w-[370px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10"/><div className="absolute left-1/2 top-1/2 h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/10"/>{BLOOD_GROUPS.map((group, index) => <OrbitGroup key={group} group={group} index={index} progress={reduced ? staticProgress : progress} radius={radius}/>)}<motion.div style={reduced ? undefined : { scale: centerScale }} className="absolute left-1/2 top-1/2 grid h-28 w-28 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#d94742] text-center shadow-[0_0_80px_rgba(223,59,54,.3)]"><div><DropMark className="mx-auto h-6 w-6 text-white"/><span className="mt-1 block text-xl font-semibold">AB+</span><span className="text-[9px] uppercase tracking-widest text-white/65">recipient</span></div></motion.div></div></div></div></section>;
}

function CompatibilityExplorer() {
  const [recipient, setRecipient] = useState<BloodGroup>("O+");
  return <section id="compatibility" className="scroll-mt-24 py-24 md:py-32"><div className="container-shell grid gap-12 lg:grid-cols-[.8fr_1.2fr]"><div><p className="eyebrow">RBC compatibility explorer</p><h2 className="display mt-4 text-5xl leading-none md:text-6xl">Who can help<br/>your patient?</h2><p className="mt-5 max-w-md text-sm leading-7 text-[#715e56]">Choose the recipient’s confirmed blood group. These are red-blood-cell donation rules; plasma compatibility is different. Always follow the blood bank’s confirmed typing and cross-match.</p></div><div className="card p-5 md:p-8"><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{BLOOD_GROUPS.map((group) => <button key={group} onClick={() => setRecipient(group)} aria-pressed={recipient === group} className={`h-14 rounded-xl border text-sm font-bold transition-all ${recipient === group ? "border-[#df3b36] bg-[#df3b36] text-white shadow-lg" : "border-[#ddcec3] bg-transparent hover:border-[#b9978a]"}`}>{group}</button>)}</div><AnimatePresence mode="wait"><motion.div key={recipient} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mt-7 rounded-2xl bg-[#2f2020] p-6 text-white"><p className="text-xs uppercase tracking-[.15em] text-white/50">{recipient} can receive red cells from</p><div className="mt-4 flex flex-wrap gap-2">{RBC_COMPATIBILITY[recipient].map((group) => <span key={group} className="badge bg-white/10 !px-3 !py-2 !text-sm text-white"><Check className="h-3.5 w-3.5 text-[#f18c82]"/>{group}</span>)}</div><p className="mt-5 text-xs leading-6 text-white/55">{recipient === "O-" ? "O- red cells are the universal donor group, but an O- recipient can receive only O-." : recipient === "AB+" ? "AB+ is the universal red-cell recipient group: all eight donor groups are RBC-compatible." : `${RBC_COMPATIBILITY[recipient].length} of 8 donor groups are compatible. Rh and ABO rules are both applied.`}</p></motion.div></AnimatePresence></div></div></section>;
}

export function HomeExperience({ initialStats }: { initialStats: PublicStats | null }) {
  const hero = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 170]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);
  const heroOpacity = useTransform(scrollYProgress, [0, .85], [1, .1]);
  const stats = initialStats;
  const lines = ["The right donor.", "Right when", "it matters."];
  return <main>
    <section ref={hero} className={`relative flex min-h-[85svh] sm:min-h-[100svh] items-center overflow-hidden bg-[#241619] pb-10 sm:pb-14 pt-20 sm:pt-28 text-[#fff7ed]`}>
      <motion.div style={reduced ? undefined : { y: heroY, scale: heroScale, opacity: heroOpacity }} className="absolute inset-0"><div className="absolute -right-[12vw] -top-[30vh] h-[90vw] w-[90vw] rounded-full bg-[radial-gradient(circle_at_40%_45%,#862b35_0%,#4b2028_37%,transparent_67%)] hidden sm:block"/><motion.div animate={reduced ? undefined : { rotate: 360 }} transition={{ duration: 80, repeat: Infinity, ease: "linear" }} className="absolute -right-24 top-10 h-[680px] w-[680px] rounded-full border border-white/[0.07] hidden sm:block"><div className="absolute inset-20 rounded-full border border-dashed border-white/[0.09]"/><div className="absolute left-1/2 top-0 h-3 w-3 rounded-full bg-[#e0524c] shadow-[0_0_30px_#e0524c]"/></motion.div></motion.div><div className="grain"/>
      <div className="container-shell relative z-10 grid gap-8 sm:gap-12 items-center lg:grid-cols-[1.25fr_.75fr]">
        <div><motion.p initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }} className="eyebrow !text-[#ed9b8e]">Voluntary donation · Private by design</motion.p><h1 className="display mt-6 text-[clamp(3.6rem,7.2vw,7.4rem)] leading-[.84]">{lines.map((line, index) => <span key={line} className="block overflow-hidden pb-2"><motion.span initial={{ y: "115%" }} animate={{ y: 0 }} transition={{ duration: .9, delay: .15 + index * .11, ease: [0.22, 1, 0.36, 1] }} className={`block ${index === 2 ? "italic text-[#ee9488]" : ""}`}>{line}</motion.span></span>)}</h1><motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .65, duration: .7 }}><p className="mt-4 sm:mt-5 max-w-xl text-base leading-7 text-[#cdbbb7]">Find medically eligible, RBC-compatible donors near your hospital. One account lets you request help and give it—without exposing personal phone numbers to the public.</p><div className="mt-5 sm:mt-7"><HeroSearch/></div></motion.div>
        </div>
        <motion.div initial={{ opacity: 0, scale: .85, rotate: 5 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: .5, duration: 1 }} className="relative mx-auto hidden aspect-square w-full max-w-[380px] lg:block"><div className="absolute inset-0 rounded-full border border-white/10"/><motion.div animate={reduced ? undefined : { y: [-8, 8, -8] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} className="absolute inset-[14%] grid place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#f26a5d,#ad2933_55%,#691e2a)] shadow-[0_35px_100px_rgba(0,0,0,.35)]"><DropMark className="h-24 w-24 text-white/90"/></motion.div><div className="absolute -left-7 bottom-12 rounded-2xl border border-white/15 bg-[#2c1c20]/85 p-4 backdrop-blur-lg"><span className="text-[10px] uppercase tracking-widest text-white/45">Eligible & available</span><p className="display mt-1 text-4xl">{stats ? stats.eligibleAvailableDonors : "—"}<span className="ml-2 font-sans text-xs font-normal tracking-normal text-white/50">donors</span></p></div><Link href="/requests" className="absolute -right-2 top-12 rounded-2xl border border-white/15 bg-[#f8f3eb] p-4 text-[#332123] shadow-xl transition-transform hover:-translate-y-1"><span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#a53b37]"><Siren className="h-3.5 w-3.5"/> Live network</span><p className="mt-2 text-sm font-semibold">{stats ? stats.openRequests : "—"} open request{stats?.openRequests === 1 ? "" : "s"}</p><span className="mt-2 flex items-center gap-1 text-xs text-[#806d66]">Review requests <ChevronRight className="h-3 w-3"/></span></Link></motion.div>
      </div><div className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[10px] uppercase tracking-[.2em] text-white/35 md:flex"><span className="h-px w-8 bg-white/20"/>Scroll to understand the network</div>
    </section>

    <section className="border-b border-[#3c2925]/10 bg-[#f8f3eb]"><div className="container-shell grid grid-cols-2 divide-x divide-[#3c2925]/10 py-8 md:grid-cols-4">{[
      [stats?.registeredDonors ?? "—", "registered donor profiles"], [stats?.eligibleAvailableDonors ?? "—", "currently eligible & available"], [stats?.acceptedPledges ?? "—", "accepted donation pledges"], ["0", "phone numbers shown publicly"],
    ].map(([value, label], index) => <motion.div key={label} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .08 }} className="px-4 py-3 first:pl-0 md:px-8"><p className="display text-4xl md:text-5xl">{value}</p><p className="mt-2 text-xs leading-5 text-[#806e66]">{label}</p></motion.div>)}</div></section>

    <section className="py-24 md:py-32"><div className="container-shell"><div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between"><div><p className="eyebrow">Needs in the network</p><h2 className="display mt-4 text-5xl md:text-6xl">Open requests.<br/><em className="text-[#b84440]">Real next steps.</em></h2></div><Link href="/requests" className="btn-secondary self-start md:self-auto">View every request <ArrowUpRight className="h-4 w-4"/></Link></div><div className="mt-10 grid gap-4 md:grid-cols-2">{stats?.recentRequests.length ? stats.recentRequests.map((request, index) => <motion.article key={request.id} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ delay: index * .08 }} className="card group p-6 transition-transform hover:-translate-y-1"><div className="flex items-center justify-between"><span className="display text-4xl text-[#b73235]">{request.bloodGroup}</span><StatusBadge status={request.urgency}/></div><h3 className="mt-5 text-lg font-semibold">{request.hospitalName}</h3><p className="mt-2 flex items-center gap-2 text-sm text-[#806d65]"><MapPin className="h-4 w-4"/>{request.city} · {request.unitsNeeded} unit{request.unitsNeeded === 1 ? "" : "s"} needed</p><div className="mt-6 h-1.5 overflow-hidden rounded-full bg-[#e8ddd3]"><div className="h-full rounded-full bg-[#d84a42] transition-all" style={{ width: `${Math.min(100, (request.acceptedUnits / request.unitsNeeded) * 100)}%` }}/></div><div className="mt-3 flex items-center justify-between text-xs text-[#806d65]"><span>{request.acceptedUnits} of {request.unitsNeeded} accepted</span><Link href={`/requests/${request.id}`} className="flex items-center gap-1 font-bold text-[#a02f30]">View & respond <ArrowRight className="h-3.5 w-3.5"/></Link></div></motion.article>) : <div className="card col-span-full p-10 text-center text-sm text-[#77645c]">{stats ? "No open requests right now. You can still register as a donor for future matches." : "Live network requests are temporarily unavailable."}</div>}</div></div></section>

    <CompatibilityScene/>

    <section id="how-it-works" className="scroll-mt-24 border-b border-[#3c2925]/10 py-24 md:py-32"><div className="container-shell"><p className="eyebrow">From need to coordinated donation</p><h2 className="display mt-4 max-w-3xl text-5xl leading-[1.02] md:text-6xl">Fast where it should be.<br/><em className="text-[#b84440]">Careful where it must be.</em></h2><div className="mt-14 grid gap-8 md:grid-cols-3">{[
      { icon: UserCheck, n: "01", title: "Build a verified donor profile", text: "Record blood group, birth date, weight, location, availability, and last whole-blood donation. We calculate age and the 90/120-day gap on the server; you see the exact next eligible date." },
      { icon: BellRing, n: "02", title: "Match only safe possibilities", text: "A verified requester creates a hospital request. Eligible, available donors in the same city or PIN receive an in-app alert and email only when their RBC group is compatible." },
      { icon: LockKeyhole, n: "03", title: "Accept, then share contact", text: "A donor accepts or declines privately. Only an explicit acceptance reveals that donor’s phone to that request’s owner. The hospital blood bank takes over final screening and cross-matching." },
    ].map((step, index) => <motion.article key={step.n} initial={{ opacity: 0, y: 45 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ delay: index * .13, duration: .65 }} className="border-t border-[#3c2925]/20 pt-6"><div className="flex items-center justify-between"><step.icon className="h-6 w-6 text-[#b84440]"/><span className="display text-3xl text-[#c9b9ae]">{step.n}</span></div><h3 className="mt-8 text-xl font-semibold tracking-tight">{step.title}</h3><p className="mt-4 text-sm leading-7 text-[#715f57]">{step.text}</p></motion.article>)}</div></div></section>

    <CompatibilityExplorer/>

    <section className="bg-[#eadfd3] py-20"><div className="container-shell grid items-center gap-10 lg:grid-cols-[1fr_1.2fr]"><div><ShieldCheck className="h-8 w-8 text-[#b84440]"/><h2 className="display mt-5 text-5xl leading-none">Connection is our job.<br/><em className="text-[#a13b39]">Care stays clinical.</em></h2></div><div><MedicalDisclaimer/><div className="mt-6 flex flex-wrap gap-3"><Link href="/register" className="btn-primary">Join as a donor <ArrowUpRight className="h-4 w-4"/></Link><Link href="/safety" className="btn-secondary">Read safety practices</Link></div></div></div></section>
  </main>;
}

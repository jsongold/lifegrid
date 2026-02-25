import { useState, useEffect, useRef, useMemo } from "react";

const STORAGE_KEY = "lifegrid-v5";
const genId = () => Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
const sameDay = (a, b) => a.toDateString() === b.toDateString();
const daysBetween = (a, b) => Math.round((b - a) / 86400000);
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CATEGORIES = [
  { value: "career", label: "Career", color: "bg-blue-100 text-blue-700", fill: "#3b82f6" },
  { value: "health", label: "Health", color: "bg-green-100 text-green-700", fill: "#22c55e" },
  { value: "finance", label: "Finance", color: "bg-amber-100 text-amber-700", fill: "#f59e0b" },
  { value: "learning", label: "Learning", color: "bg-purple-100 text-purple-700", fill: "#a855f7" },
  { value: "personal", label: "Personal", color: "bg-rose-100 text-rose-700", fill: "#f43f5e" },
];
const PRIORITY_COLORS = { high: "border-l-red-400", medium: "border-l-yellow-400", low: "border-l-gray-300" };
const initData = () => ({ goals: [], scheduleBlocks: [], progressHistory: [] });

const I = {
  schedule: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>,
  goals: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
  grid: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  plus: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>,
  edit: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  trash: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  x: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>,
  back: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>,
  chev: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>,
  left: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>,
  right: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>,
  spark: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>,
  chevRight: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>,
  predict: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>,
};

// ─── Sheet ───
function Sheet({ onClose, title, children }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white w-full max-w-lg rounded-t-2xl p-5 pb-8 max-h-[85vh] overflow-y-auto animate-slideUp">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-1 text-gray-400">{I.x}</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ProgressModal({ goal, onClose, onSave }) {
  const [progress, setProgress] = useState(goal?.progress || 0);
  const [memo, setMemo] = useState("");
  if (!goal) return null;
  const cat = CATEGORIES.find((c) => c.value === goal.category);
  return (
    <Sheet onClose={onClose} title="Update Progress">
      <div className="mb-4">
        {cat && <span className={`text-xs px-2 py-0.5 rounded-full ${cat.color}`}>{cat.label}</span>}
        <p className="font-medium text-gray-900 text-sm mt-1">{goal.title}</p>
      </div>
      <div className="text-center mb-4"><div className="text-5xl font-bold text-gray-900">{progress}<span className="text-2xl text-gray-400">%</span></div></div>
      <input type="range" min="0" max="100" step="5" value={progress} onChange={(e) => setProgress(parseInt(e.target.value))} className="w-full accent-blue-500 h-2 mb-2" />
      <div className="flex gap-2 mb-4">
        {[0, 25, 50, 75, 100].map((v) => (
          <button key={v} onClick={() => setProgress(v)} className={`flex-1 py-2 rounded-lg text-sm font-medium ${progress === v ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}>{v}%</button>
        ))}
      </div>
      <textarea value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="Note (optional)" rows={2} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none outline-none focus:ring-2 focus:ring-blue-500 mb-4" />
      <button onClick={() => { onSave(goal.id, progress, memo); onClose(); }} className="w-full bg-blue-600 active:bg-blue-700 text-white py-3 rounded-xl font-medium">Save</button>
    </Sheet>
  );
}

// ─── Schedule ───
function ScheduleForm({ block, onSave, onClose, selectedDate }) {
  const defH = new Date().getHours();
  const [form, setForm] = useState(block || { id: genId(), title: "", date: selectedDate || today(), startHour: defH, startMin: 0, endHour: Math.min(defH+1,23), endMin: 0, color: "blue" });
  const u = (k,v) => setForm(p => ({...p,[k]:v}));
  const colors = ["blue","green","amber","purple","rose","gray"];
  const cc = { blue:"bg-blue-400", green:"bg-green-400", amber:"bg-amber-400", purple:"bg-purple-400", rose:"bg-rose-400", gray:"bg-gray-400" };
  return (
    <Sheet onClose={onClose} title={block?"Edit Event":"Add Event"}>
      <div className="space-y-3">
        <input type="text" value={form.title} onChange={e=>u("title",e.target.value)} placeholder="Event name" autoFocus className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"/>
        <div><label className="text-xs text-gray-500 mb-1 block">Date</label><input type="date" value={form.date} onChange={e=>u("date",e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none"/></div>
        <div className="grid grid-cols-2 gap-3">
          {["start","end"].map(t=>(
            <div key={t}><label className="text-xs text-gray-500 mb-1 block capitalize">{t}</label>
              <div className="flex gap-1">
                <select value={form[t+"Hour"]} onChange={e=>u(t+"Hour",parseInt(e.target.value))} className="flex-1 px-2 py-2 border border-gray-200 rounded-lg text-sm outline-none">{Array.from({length:24},(_,i)=><option key={i} value={i}>{String(i).padStart(2,"0")}</option>)}</select>
                <select value={form[t+"Min"]} onChange={e=>u(t+"Min",parseInt(e.target.value))} className="flex-1 px-2 py-2 border border-gray-200 rounded-lg text-sm outline-none">{[0,15,30,45].map(m=><option key={m} value={m}>{String(m).padStart(2,"0")}</option>)}</select>
              </div>
            </div>
          ))}
        </div>
        <div><label className="text-xs text-gray-500 mb-1 block">Color</label><div className="flex gap-2">{colors.map(c=><button key={c} onClick={()=>u("color",c)} className={`w-8 h-8 rounded-full ${cc[c]} transition-all ${form.color===c?"ring-2 ring-offset-2 scale-110":"opacity-50"}`}/>)}</div></div>
      </div>
      <div className="flex gap-2 mt-4">
        <button onClick={()=>{if(form.title.trim()){onSave(form);onClose();}}} className="flex-1 bg-blue-600 active:bg-blue-700 text-white py-3 rounded-xl font-medium">{block?"Update":"Add"}</button>
        {block&&<button onClick={()=>{onSave(null,block.id);onClose();}} className="px-4 py-3 bg-red-50 text-red-600 rounded-xl font-medium">Delete</button>}
      </div>
    </Sheet>
  );
}

function GoalForm({ goal, onSave, onClose }) {
  const [form, setForm] = useState(goal||{id:genId(),title:"",description:"",category:"career",priority:"medium",progress:0,targetDate:"",tasks:[],createdAt:new Date().toISOString()});
  const u=(k,v)=>setForm(p=>({...p,[k]:v}));
  return (
    <Sheet onClose={onClose} title={goal?"Edit Goal":"New Goal"}>
      <div className="space-y-3">
        <input type="text" value={form.title} onChange={e=>u("title",e.target.value)} placeholder="Goal title" autoFocus className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"/>
        <textarea value={form.description} onChange={e=>u("description",e.target.value)} placeholder="Details (optional)" rows={2} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none outline-none focus:ring-2 focus:ring-blue-500"/>
        <div className="grid grid-cols-3 gap-2">
          <div><label className="text-xs text-gray-500 mb-1 block">Category</label><select value={form.category} onChange={e=>u("category",e.target.value)} className="w-full px-2 py-2 border border-gray-200 rounded-lg text-sm outline-none">{CATEGORIES.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
          <div><label className="text-xs text-gray-500 mb-1 block">Priority</label><select value={form.priority} onChange={e=>u("priority",e.target.value)} className="w-full px-2 py-2 border border-gray-200 rounded-lg text-sm outline-none"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></div>
          <div><label className="text-xs text-gray-500 mb-1 block">Deadline</label><input type="date" value={form.targetDate} onChange={e=>u("targetDate",e.target.value)} className="w-full px-2 py-2 border border-gray-200 rounded-lg text-sm outline-none"/></div>
        </div>
      </div>
      <button onClick={()=>{if(form.title.trim()){onSave({...form,tasks:form.tasks||[],updatedAt:new Date().toISOString()});onClose();}}} className="w-full bg-blue-600 active:bg-blue-700 text-white py-3 rounded-xl font-medium mt-4">{goal?"Update":"Add"}</button>
    </Sheet>
  );
}

// ─── Schedule Views ───
function DayView({date,blocks,onBlockTap}){
  const ref=useRef(null);const now=new Date();const isTd=sameDay(new Date(date),now);const db=blocks.filter(b=>b.date===date);
  const cm={blue:"bg-blue-100 border-blue-300 text-blue-800",green:"bg-green-100 border-green-300 text-green-800",amber:"bg-amber-100 border-amber-300 text-amber-800",purple:"bg-purple-100 border-purple-300 text-purple-800",rose:"bg-rose-100 border-rose-300 text-rose-800",gray:"bg-gray-100 border-gray-300 text-gray-700"};
  useEffect(()=>{if(ref.current&&isTd)ref.current.scrollTop=Math.max(0,now.getHours()*56-100);},[date]);
  return(<div ref={ref} className="flex-1 overflow-y-auto relative"><div className="relative" style={{height:`${24*56}px`}}>
    {Array.from({length:24},(_,h)=>(<div key={h} className="absolute w-full flex items-start" style={{top:`${h*56}px`,height:"56px"}}><div className="w-11 text-right pr-2 text-xs text-gray-400 -mt-2 select-none">{String(h).padStart(2,"0")}</div><div className="flex-1 border-t border-gray-100 h-full"/></div>))}
    {isTd&&<div className="absolute left-11 right-0 flex items-center z-20 pointer-events-none" style={{top:`${(now.getHours()+now.getMinutes()/60)*56}px`}}><div className="w-2.5 h-2.5 rounded-full bg-red-500 -ml-1"/><div className="flex-1 border-t-2 border-red-500"/></div>}
    {db.map(b=>{const top=(b.startHour+b.startMin/60)*56;const h=Math.max((b.endHour+b.endMin/60)*56-top,22);return(<div key={b.id} className={`absolute left-12 right-2 ${cm[b.color]||cm.blue} border rounded-lg px-2.5 py-1 z-10 cursor-pointer active:opacity-80 overflow-hidden`} style={{top:`${top}px`,height:`${h}px`}} onClick={()=>onBlockTap(b)}><div className="text-xs font-medium truncate">{b.title}</div>{h>28&&<div className="text-xs opacity-60">{String(b.startHour).padStart(2,"0")}:{String(b.startMin).padStart(2,"0")}-{String(b.endHour).padStart(2,"0")}:{String(b.endMin).padStart(2,"0")}</div>}</div>);})}
  </div></div>);
}
function WeekView({baseDate,blocks,onDayTap}){
  const start=new Date(baseDate);start.setDate(start.getDate()-start.getDay());const days=Array.from({length:7},(_,i)=>addDays(start,i));
  return(<div className="flex-1 overflow-y-auto px-2 py-2"><div className="grid grid-cols-7 gap-1 mb-2">{WEEKDAYS.map((w,i)=><div key={w} className={`text-center text-xs font-medium ${i===0?"text-red-400":i===6?"text-blue-400":"text-gray-400"}`}>{w}</div>)}</div>
    <div className="grid grid-cols-7 gap-1">{days.map(d=>{const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;const db=blocks.filter(b=>b.date===ds);const isTd=sameDay(d,new Date());const dotColors={blue:"bg-blue-400",green:"bg-green-400",amber:"bg-amber-400",purple:"bg-purple-400",rose:"bg-rose-400",gray:"bg-gray-400"};return(<button key={ds} onClick={()=>onDayTap(ds)} className={`p-2 rounded-xl text-center min-h-[80px] flex flex-col items-center ${isTd?"bg-blue-50 border border-blue-200":"bg-white border border-gray-100 active:bg-gray-50"}`}><span className={`text-sm font-medium ${isTd?"text-blue-600":"text-gray-700"}`}>{d.getDate()}</span><div className="flex flex-col gap-0.5 mt-1 w-full">{db.slice(0,3).map(b=><div key={b.id} className={`h-1.5 rounded-full ${dotColors[b.color]||dotColors.blue} w-full`}/>)}{db.length>3&&<span className="text-xs text-gray-400">+{db.length-3}</span>}</div></button>);})}</div></div>);
}
function MonthView({baseDate,blocks,onDayTap}){
  const d=new Date(baseDate);const y=d.getFullYear(),m=d.getMonth();const fd=new Date(y,m,1).getDay();const dim=new Date(y,m+1,0).getDate();const cells=[];for(let i=0;i<fd;i++)cells.push(null);for(let i=1;i<=dim;i++)cells.push(i);
  return(<div className="flex-1 overflow-y-auto px-3 py-2"><div className="grid grid-cols-7 gap-1 mb-2">{WEEKDAYS.map((w,i)=><div key={w} className={`text-center text-xs font-medium ${i===0?"text-red-400":i===6?"text-blue-400":"text-gray-400"}`}>{w}</div>)}</div>
    <div className="grid grid-cols-7 gap-1">{cells.map((day,idx)=>{if(!day)return<div key={idx}/>;const ds=`${y}-${String(m+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;const cnt=blocks.filter(b=>b.date===ds).length;const isTd=sameDay(new Date(ds),new Date());return(<button key={idx} onClick={()=>onDayTap(ds)} className={`aspect-square rounded-lg flex flex-col items-center justify-center ${isTd?"bg-blue-600 text-white":"text-gray-700 active:bg-gray-100"}`}><span className="text-sm">{day}</span>{cnt>0&&<div className={`w-1.5 h-1.5 rounded-full mt-0.5 ${isTd?"bg-white":"bg-blue-500"}`}/>}</button>);})}</div></div>);
}
function ScheduleView({blocks,onAdd,onEdit,onDelete}){
  const [vm,setVm]=useState("day");const [sd,setSd]=useState(today());const [sf,setSf]=useState(false);const [eb,setEb]=useState(null);
  const d=new Date(sd);const hl=vm==="month"?d.toLocaleString("en",{month:"long",year:"numeric"}):vm==="week"?d.toLocaleString("en",{month:"short",year:"numeric"}):`${d.toLocaleString("en",{month:"short"})} ${d.getDate()} (${WEEKDAYS[d.getDay()]})`;
  const nav=dir=>{const cur=new Date(sd);if(vm==="month"){cur.setMonth(cur.getMonth()+dir);cur.setDate(1);}else{const inc=vm==="week"?7:1;cur.setDate(cur.getDate()+dir*inc);}setSd(`${cur.getFullYear()}-${String(cur.getMonth()+1).padStart(2,"0")}-${String(cur.getDate()).padStart(2,"0")}`);};
  const save=(b,did)=>{if(did)onDelete(did);else if(eb)onEdit(b);else onAdd(b);};
  return(<div className="flex flex-col h-full">
    <div className="px-4 py-2 border-b border-gray-100"><div className="flex items-center justify-between mb-2"><div className="flex items-center gap-2"><button onClick={()=>nav(-1)} className="p-1 text-gray-400">{I.left}</button><span className="font-bold text-gray-900 text-sm min-w-[130px] text-center">{hl}</span><button onClick={()=>nav(1)} className="p-1 text-gray-400">{I.right}</button></div><button onClick={()=>setSd(today())} className="text-xs text-blue-600 px-2 py-1 bg-blue-50 rounded-full">Today</button></div>
      <div className="flex gap-1">{["day","week","month"].map(m=><button key={m} onClick={()=>setVm(m)} className={`flex-1 py-1.5 rounded-lg text-xs font-medium ${vm===m?"bg-gray-900 text-white":"bg-gray-100 text-gray-500"}`}>{{day:"Day",week:"Week",month:"Month"}[m]}</button>)}</div></div>
    {vm==="day"&&<DayView date={sd} blocks={blocks} onBlockTap={b=>{setEb(b);setSf(true);}}/>}{vm==="week"&&<WeekView baseDate={sd} blocks={blocks} onDayTap={ds=>{setSd(ds);setVm("day");}}/>}{vm==="month"&&<MonthView baseDate={sd} blocks={blocks} onDayTap={ds=>{setSd(ds);setVm("day");}}/>}
    <div className="flex justify-center pb-2"><button onClick={()=>{setEb(null);setSf(true);}} className="bg-blue-600 active:bg-blue-700 text-white w-12 h-12 rounded-full shadow-lg flex items-center justify-center">{I.plus}</button></div>
    {sf&&<ScheduleForm block={eb} selectedDate={sd} onSave={save} onClose={()=>{setSf(false);setEb(null);}}/>}
  </div>);
}

// ─── Goal Detail (tasks + prediction inside) ───
function GoalDetail({goal,onBack,onUpdateGoal,onProgressTap,progressHistory}){
  const [taskText,setTaskText]=useState("");const [aiLoading,setAiLoading]=useState(false);const [showDone,setShowDone]=useState(false);const [showPredict,setShowPredict]=useState(false);
  const tasks=goal.tasks||[];const pending=tasks.filter(t=>!t.done);const done=tasks.filter(t=>t.done);
  const cat=CATEGORIES.find(c=>c.value===goal.category);const daysLeft=goal.targetDate?Math.ceil((new Date(goal.targetDate)-new Date())/86400000):null;
  const pColor=goal.progress>=80?"bg-green-500":goal.progress>=50?"bg-blue-500":goal.progress>=20?"bg-amber-500":"bg-gray-300";

  // Prediction calc
  const prediction = useMemo(()=>{
    const history=(progressHistory||[]).filter(h=>h.goalId===goal.id).sort((a,b)=>new Date(a.date)-new Date(b.date));
    let rate=0;
    if(history.length>=2){const f=history[0],l=history[history.length-1];rate=(l.progress-f.progress)/Math.max(1,daysBetween(new Date(f.date),new Date(l.date)));}
    else if(goal.createdAt){rate=goal.progress/Math.max(1,daysBetween(new Date(goal.createdAt),new Date()));}
    const d100=rate>0?Math.ceil((100-goal.progress)/rate):null;
    const pts=[7,14,30,60,90].map(d=>({days:d,value:Math.min(100,Math.round(goal.progress+rate*d))}));
    return{rate,daysTo100:d100,completionDate:d100?addDays(new Date(),d100):null,points:pts};
  },[goal,progressHistory]);

  const addTask=t=>{onUpdateGoal({...goal,tasks:[{id:genId(),text:t,done:false,createdAt:new Date().toISOString()},...tasks]});};
  const toggleTask=id=>{onUpdateGoal({...goal,tasks:tasks.map(t=>t.id===id?{...t,done:!t.done}:t)});};
  const deleteTask=id=>{onUpdateGoal({...goal,tasks:tasks.filter(t=>t.id!==id)});};

  const generateTasks=async()=>{
    setAiLoading(true);
    try{
      const resp=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages:[{role:"user",content:`Generate 3-5 specific actionable tasks for this goal.\n\nGoal: "${goal.title}"\nDescription: ${goal.description||"N/A"}\nProgress: ${goal.progress}%\n${goal.targetDate?`Deadline: ${goal.targetDate}`:""}\n${pending.length?`Existing (no duplicates): ${pending.map(t=>t.text).join(", ")}`:""}\n\nReturn ONLY a JSON array. Example: ["Task 1","Task 2"]`}]})});
      const data=await resp.json();const txt=data.content?.[0]?.text||"[]";const gen=JSON.parse(txt.replace(/```json|```/g,"").trim());
      if(Array.isArray(gen))onUpdateGoal({...goal,tasks:[...gen.map(t=>({id:genId(),text:t,done:false,createdAt:new Date().toISOString()})),...tasks]});
    }catch(e){console.error(e);}
    setAiLoading(false);
  };

  return(<div className="flex flex-col h-full">
    <div className="px-4 py-3 border-b border-gray-100"><button onClick={onBack} className="flex items-center gap-1 text-blue-600 text-sm">{I.back}<span>Goals</span></button></div>
    <div className="flex-1 overflow-y-auto px-4 py-3">
      {/* Summary */}
      <div className={`bg-white border-l-4 ${PRIORITY_COLORS[goal.priority]} border border-gray-200 rounded-xl p-4 mb-4`}>
        <div className="flex items-center gap-2 mb-1">{cat&&<span className={`text-xs px-1.5 py-0.5 rounded-full ${cat.color}`}>{cat.label}</span>}{daysLeft!==null&&<span className={`text-xs ${daysLeft<0?"text-red-500":daysLeft<=7?"text-amber-600":"text-gray-400"}`}>{daysLeft<0?`${Math.abs(daysLeft)}d overdue`:daysLeft===0?"Today":`${daysLeft}d left`}</span>}</div>
        <h2 className="font-bold text-gray-900 text-lg mb-1">{goal.title}</h2>
        {goal.description&&<p className="text-sm text-gray-500 mb-3">{goal.description}</p>}
        <div className="flex items-center gap-3 mb-2" onClick={()=>onProgressTap(goal)}><div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden"><div className={`${pColor} h-full rounded-full transition-all`} style={{width:`${goal.progress}%`}}/></div><span className="text-sm font-bold text-gray-700">{goal.progress}%</span></div>
        <button onClick={()=>onProgressTap(goal)} className="text-xs text-blue-600">Update progress →</button>
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-100">
          <div className="text-center"><div className="text-lg font-bold text-gray-800">{pending.length}</div><div className="text-xs text-gray-400">Pending</div></div>
          <div className="text-center"><div className="text-lg font-bold text-green-600">{done.length}</div><div className="text-xs text-gray-400">Done</div></div>
          {tasks.length>0&&<div className="ml-auto text-center"><div className="text-lg font-bold text-blue-600">{Math.round(done.length/tasks.length*100)}%</div><div className="text-xs text-gray-400">Complete</div></div>}
        </div>
      </div>

      {/* Prediction section (collapsible) */}
      <button onClick={()=>setShowPredict(!showPredict)} className="w-full flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 mb-3 active:bg-gray-50">
        <div className="flex items-center gap-2"><span className="text-gray-500">{I.predict}</span><span className="text-sm font-medium text-gray-800">Prediction</span></div>
        <div className="flex items-center gap-2">
          {prediction.daysTo100&&<span className="text-xs text-blue-600 font-medium">{prediction.completionDate?.toLocaleDateString("en",{month:"short",day:"numeric"})}</span>}
          <span className={`transition-transform ${showPredict?"rotate-0":"-rotate-90"}`}>{I.chev}</span>
        </div>
      </button>
      {showPredict&&(
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="text-center"><div className="text-xs text-gray-400">Daily rate</div><div className="text-sm font-bold text-gray-700">{prediction.rate>0?`+${prediction.rate.toFixed(1)}%`:"—"}</div></div>
            {prediction.daysTo100&&<div className="text-center"><div className="text-xs text-gray-400">Est. complete</div><div className="text-sm font-bold text-green-600">{prediction.daysTo100}d</div></div>}
          </div>
          <div className="space-y-1.5">
            {prediction.points.map(p=>(
              <div key={p.days} className="flex items-center gap-2">
                <span className="text-xs text-gray-400 w-10">{p.days}d</span>
                <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden"><div className={`h-full rounded-full ${p.value>=100?"bg-green-500":"bg-blue-400"}`} style={{width:`${p.value}%`}}/></div>
                <span className={`text-xs font-mono w-10 text-right ${p.value>=100?"text-green-600":"text-gray-500"}`}>{p.value}%</span>
              </div>
            ))}
          </div>
          {prediction.rate<=0&&<div className="mt-2 text-xs text-amber-600 text-center">Not enough data yet</div>}
        </div>
      )}

      {/* Tasks */}
      <form onSubmit={e=>{e.preventDefault();if(taskText.trim()){addTask(taskText.trim());setTaskText("");}}} className="flex gap-2 mb-3">
        <input type="text" value={taskText} onChange={e=>setTaskText(e.target.value)} placeholder="Add a task..." className="flex-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"/>
        <button type="submit" className="bg-blue-600 active:bg-blue-700 text-white px-3 rounded-lg">{I.plus}</button>
      </form>
      <button onClick={generateTasks} disabled={aiLoading} className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium mb-4 ${aiLoading?"bg-purple-100 text-purple-400":"bg-purple-50 text-purple-700 border border-purple-200 active:bg-purple-100"}`}>
        {aiLoading?<><span className="animate-spin">&#8987;</span>Generating...</>:<>{I.spark} Generate tasks with AI</>}
      </button>
      <div className="space-y-1.5">
        {pending.map(t=>(<div key={t.id} className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-3.5 py-3"><button onClick={()=>toggleTask(t.id)} className="w-5 h-5 rounded-full border-2 border-gray-300 flex-shrink-0"/><span className="flex-1 text-sm text-gray-800">{t.text}</span><button onClick={()=>deleteTask(t.id)} className="text-gray-300 active:text-red-500 p-1">{I.trash}</button></div>))}
      </div>
      {done.length>0&&(<div className="mt-4"><button onClick={()=>setShowDone(!showDone)} className="flex items-center gap-1 text-xs text-gray-400 mb-2"><span className={`transition-transform ${showDone?"rotate-0":"-rotate-90"}`}>{I.chev}</span>Completed ({done.length})</button>
        {showDone&&<div className="space-y-1.5">{done.map(t=>(<div key={t.id} className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-3.5 py-3"><button onClick={()=>toggleTask(t.id)} className="w-5 h-5 rounded-full bg-blue-500 flex-shrink-0 flex items-center justify-center"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg></button><span className="flex-1 text-sm text-gray-400 line-through">{t.text}</span><button onClick={()=>deleteTask(t.id)} className="text-gray-300 active:text-red-500 p-1">{I.trash}</button></div>))}</div>}
      </div>)}
    </div>
  </div>);
}

// ─── Goals List ───
function GoalsView({goals,onAdd,onEdit,onDelete,onSelect}){
  const [sf,setSf]=useState(false);const [eg,setEg]=useState(null);
  return(<div className="flex flex-col h-full">
    <div className="px-4 py-3 border-b border-gray-100"><h2 className="font-bold text-gray-900">Goals</h2></div>
    <div className="flex-1 overflow-y-auto px-4 py-3">
      {goals.length===0?(<div className="text-center py-16"><div className="text-3xl mb-2">&#127919;</div><p className="text-sm text-gray-400">Add your first goal</p></div>):
      (<div className="space-y-2">{goals.map(g=>{const cat=CATEGORIES.find(c=>c.value===g.category);const dl=g.targetDate?Math.ceil((new Date(g.targetDate)-new Date())/86400000):null;const pc=g.progress>=80?"bg-green-500":g.progress>=50?"bg-blue-500":g.progress>=20?"bg-amber-500":"bg-gray-300";const tc=(g.tasks||[]).length;const dc=(g.tasks||[]).filter(t=>t.done).length;
        return(<div key={g.id} className={`bg-white border-l-4 ${PRIORITY_COLORS[g.priority]} border border-gray-200 rounded-xl p-3.5 active:bg-gray-50`} onClick={()=>onSelect(g.id)}>
          <div className="flex items-start justify-between"><div className="flex-1 min-w-0"><div className="flex items-center gap-1.5 mb-1 flex-wrap">{cat&&<span className={`text-xs px-1.5 py-0.5 rounded-full ${cat.color}`}>{cat.label}</span>}{dl!==null&&<span className={`text-xs ${dl<0?"text-red-500":dl<=7?"text-amber-600":"text-gray-400"}`}>{dl<0?`${Math.abs(dl)}d overdue`:dl===0?"Today":`${dl}d left`}</span>}</div><p className="font-medium text-gray-900 text-sm">{g.title}</p></div>
            <div className="flex items-center gap-1 ml-2" onClick={e=>e.stopPropagation()}><button onClick={()=>{setEg(g);setSf(true);}} className="p-1.5 text-gray-300 active:text-blue-600">{I.edit}</button><button onClick={()=>onDelete(g.id)} className="p-1.5 text-gray-300 active:text-red-600">{I.trash}</button><span className="text-gray-300 ml-1">{I.chevRight}</span></div></div>
          <div className="flex items-center gap-2 mt-2"><div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden"><div className={`${pc} h-full rounded-full transition-all`} style={{width:`${g.progress}%`}}/></div><span className="text-xs font-mono text-gray-400 w-9 text-right">{g.progress}%</span></div>
          {tc>0&&<div className="text-xs text-gray-400 mt-1.5">{dc}/{tc} tasks done</div>}
        </div>);})}</div>)}
    </div>
    <div className="flex justify-center pb-2"><button onClick={()=>{setEg(null);setSf(true);}} className="bg-blue-600 active:bg-blue-700 text-white w-12 h-12 rounded-full shadow-lg flex items-center justify-center">{I.plus}</button></div>
    {sf&&<GoalForm goal={eg} onSave={g=>eg?onEdit(g):onAdd(g)} onClose={()=>{setSf(false);setEg(null);}}/>}
  </div>);
}

// ─── Mandala Detail (extracted from IIFE) ───
function MandalaDetail({goals, selectedCell, setSelectedCell, getProgressColor}) {
  if (!selectedCell || selectedCell.type !== "mandala") return null;
  const goal = goals.find(g => g.id === selectedCell.goalId);
  if (!goal) return null;
  const tasks = (goal.tasks || []).slice(0, 8);
  const cat = CATEGORIES.find(c => c.value === goal.category);
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 mb-3">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {cat && <span className={`text-xs px-1.5 py-0.5 rounded-full ${cat.color}`}>{cat.label}</span>}
          <span className="font-medium text-sm text-gray-900">{goal.title}</span>
        </div>
        <button onClick={() => setSelectedCell(null)} className="text-gray-400 p-1">{I.x}</button>
      </div>
      <div className="grid grid-cols-3 gap-1 mb-3">
        {Array.from({length: 9}, (_, i) => {
          if (i === 4) {
            return (<div key={i} className={`aspect-square rounded-lg ${getProgressColor(goal.progress)} flex items-center justify-center`}><span className="text-white text-xs font-bold">{goal.progress}%</span></div>);
          }
          const tIdx = i > 4 ? i - 1 : i;
          const task = tasks[tIdx];
          if (!task) return (<div key={i} className="aspect-square rounded-lg bg-gray-50 border border-dashed border-gray-200" />);
          return (
            <div key={i} className={`aspect-square rounded-lg border flex items-center justify-center p-1 ${task.done ? "bg-green-50 border-green-200" : "bg-white border-gray-200"}`}>
              <span className={`text-center leading-tight ${task.done ? "text-green-600 line-through" : "text-gray-700"}`} style={{fontSize: "9px"}}>{task.text}</span>
            </div>
          );
        })}
      </div>
      <div className="space-y-1">
        {tasks.map((t) => t && (
          <div key={t.id} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-sm flex-shrink-0 ${t.done ? "bg-green-500" : "bg-gray-200"}`} />
            <span className={`text-xs ${t.done ? "text-gray-400 line-through" : "text-gray-700"}`}>{t.text}</span>
          </div>
        ))}
        {tasks.length === 0 && <p className="text-xs text-gray-400 text-center py-2">No tasks yet</p>}
      </div>
    </div>
  );
}

// ─── Timeline Detail (extracted from IIFE) ───
function TimelineDetail({goals, selectedCell, setSelectedCell, getProgressColor}) {
  if (!selectedCell || selectedCell.type !== "time") return null;
  const day = selectedCell.data;
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="font-medium text-sm text-gray-900">{new Date(day.date).toLocaleDateString("en", {weekday: "short", month: "short", day: "numeric"})}</span>
        <button onClick={() => setSelectedCell(null)} className="text-gray-400 p-1">{I.x}</button>
      </div>
      {day.history.length === 0 ? (
        <p className="text-xs text-gray-400 text-center py-4">No activity recorded</p>
      ) : (
        <div className="space-y-2">
          {day.history.map((h, i) => {
            const goal = goals.find(g => g.id === h.goalId);
            const cat = goal ? CATEGORIES.find(c => c.value === goal.category) : null;
            return (
              <div key={i} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg ${getProgressColor(h.progress)} flex items-center justify-center`}>
                  <span className="text-white text-xs font-bold">{h.progress}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-gray-800 truncate">{goal?.title || "Unknown"}</p>
                  {h.memo && <p className="text-xs text-gray-400 truncate">{h.memo}</p>}
                </div>
                {cat && <span className={`text-xs px-1.5 py-0.5 rounded-full ${cat.color} flex-shrink-0`}>{cat.label}</span>}
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-3 pt-3 border-t border-gray-100">
        <p className="text-xs text-gray-400 mb-2">Goal progress grid</p>
        <div className="grid grid-cols-5 gap-1">
          {goals.slice(0, 10).map(g => {
            const dayH = day.history.find(h => h.goalId === g.id);
            const p = dayH ? dayH.progress : g.progress;
            return (
              <div key={g.id} className={`aspect-square rounded-lg ${getProgressColor(p)} flex flex-col items-center justify-center p-0.5`}>
                <span className="text-white font-bold" style={{fontSize: "10px"}}>{p}%</span>
                <span className="text-white opacity-70 text-center leading-tight truncate w-full" style={{fontSize: "7px"}}>{g.title}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── GRID VIEW: Mandala + Time Grid ───
function GridView({goals,progressHistory}){
  const [selectedCell,setSelectedCell]=useState(null);// {type:"mandala"|"time", goalId, ...}
  const [gridMode,setGridMode]=useState("mandala");// mandala | time

  // ── Mandala Chart (9x9 = center goal + 8 sub-areas, each with 8 tasks) ──
  const mandalaData = useMemo(()=>{
    // Map up to 9 goals into mandala structure
    // Center = life vision (first goal or "LifeGrid")
    // 8 surrounding = goals, each containing up to 8 tasks
    const g = goals.slice(0,9);
    const center = g.length>0?{label:g[0].title,goal:g[0],progress:g[0].progress}:{label:"LifeGrid",goal:null,progress:0};
    const surrounding = Array.from({length:8},(_,i)=>{
      const goal = g[i+1]||null;
      if(!goal) return {label:"",goal:null,progress:0,tasks:[]};
      const tasks = (goal.tasks||[]).slice(0,8);
      while(tasks.length<8)tasks.push(null);
      return {label:goal.title,goal,progress:goal.progress,tasks};
    });
    return {center,surrounding};
  },[goals]);

  // ── Time Grid: heatmap of progress/activity over days ──
  const timeData = useMemo(()=>{
    const days = 56; // 8 weeks
    const startDate = addDays(new Date(),-days+1);
    return Array.from({length:days},(_,i)=>{
      const d = addDays(startDate,i);
      const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      const dayHistory = (progressHistory||[]).filter(h=>{
        const hd = new Date(h.date);
        return sameDay(hd,d);
      });
      const updates = dayHistory.length;
      const totalProgress = dayHistory.reduce((s,h)=>s+h.progress,0);
      return {date:ds,d,updates,totalProgress,history:dayHistory,isToday:sameDay(d,new Date())};
    });
  },[goals,progressHistory]);

  const getHeatColor = (updates) => {
    if(updates===0)return "bg-gray-100";
    if(updates===1)return "bg-blue-200";
    if(updates===2)return "bg-blue-400";
    return "bg-blue-600";
  };

  const getProgressColor = (p) => {
    if(p>=80)return "bg-green-500";if(p>=60)return "bg-blue-500";if(p>=40)return "bg-amber-400";if(p>=20)return "bg-amber-300";if(p>0)return "bg-gray-300";return "bg-gray-100";
  };

  return(<div className="flex flex-col h-full">
    <div className="px-4 py-2 border-b border-gray-100">
      <h2 className="font-bold text-gray-900 mb-2">Grid</h2>
      <div className="flex gap-1">
        {["mandala","time"].map(m=>(
          <button key={m} onClick={()=>{setGridMode(m);setSelectedCell(null);}} className={`flex-1 py-1.5 rounded-lg text-xs font-medium ${gridMode===m?"bg-gray-900 text-white":"bg-gray-100 text-gray-500"}`}>
            {{mandala:"Mandala",time:"Timeline"}[m]}
          </button>
        ))}
      </div>
    </div>

    <div className="flex-1 overflow-y-auto px-3 py-3">
      {gridMode==="mandala"?(
        <>
          {/* 3x3 overview grid of the mandala */}
          <div className="grid grid-cols-3 gap-1.5 mb-4">
            {/* Layout: positions map to mandala sectors */}
            {[0,1,2,3,-1,4,5,6,7].map((sIdx,pos)=>{
              if(sIdx===-1){
                // Center cell
                const c = mandalaData.center;
                return(
                  <button key="center" onClick={()=>setSelectedCell(c.goal?{type:"mandala",goalId:c.goal.id}:null)}
                    className={`aspect-square rounded-xl bg-blue-600 flex flex-col items-center justify-center p-1 active:opacity-80`}>
                    <span className="text-white text-xs font-bold text-center leading-tight line-clamp-2">{c.label}</span>
                    {c.goal&&<span className="text-blue-200 text-xs mt-0.5">{c.progress}%</span>}
                  </button>
                );
              }
              const s = mandalaData.surrounding[sIdx];
              if(!s.goal)return(<div key={pos} className="aspect-square rounded-xl bg-gray-50 border border-dashed border-gray-200 flex items-center justify-center"><span className="text-gray-300 text-xs">+</span></div>);
              return(
                <button key={pos} onClick={()=>setSelectedCell({type:"mandala",goalId:s.goal.id})}
                  className={`aspect-square rounded-xl bg-white border border-gray-200 flex flex-col items-center justify-center p-1 active:bg-gray-50 relative overflow-hidden`}>
                  {/* Progress fill */}
                  <div className={`absolute bottom-0 left-0 right-0 ${getProgressColor(s.progress)} opacity-20`} style={{height:`${s.progress}%`}}/>
                  <span className="text-gray-800 text-xs font-medium text-center leading-tight line-clamp-2 relative z-10">{s.label}</span>
                  <span className="text-gray-400 text-xs relative z-10">{s.progress}%</span>
                </button>
              );
            })}
          </div>

          {/* Expanded mandala detail for selected goal */}
          <MandalaDetail goals={goals} selectedCell={selectedCell} setSelectedCell={setSelectedCell} getProgressColor={getProgressColor} />

          {/* Legend */}
          <div className="flex items-center gap-3 justify-center text-xs text-gray-400 mt-2">
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-green-500 opacity-20"/><span>80%+</span></div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-blue-500 opacity-20"/><span>50%+</span></div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-amber-400 opacity-20"/><span>20%+</span></div>
          </div>
        </>
      ):(
        <>
          {/* Time Grid: 8 weeks x 7 days heatmap */}
          <div className="mb-3">
            <div className="flex gap-1 mb-1 pl-8">
              {WEEKDAYS.map(w=><div key={w} className="flex-1 text-center text-xs text-gray-400">{w[0]}</div>)}
            </div>
            {Array.from({length:8},(_,week)=>{
              const weekDays = timeData.slice(week*7,(week+1)*7);
              const weekStart = weekDays[0];
              return(
                <div key={week} className="flex gap-1 mb-1 items-center">
                  <div className="w-7 text-right pr-1 text-xs text-gray-400">{weekStart?`${new Date(weekStart.date).getMonth()+1}/${new Date(weekStart.date).getDate()}`:""}</div>
                  {weekDays.map((day,di)=>(
                    <button key={di} onClick={()=>setSelectedCell({type:"time",date:day.date,data:day})}
                      className={`flex-1 aspect-square rounded-md transition-all ${getHeatColor(day.updates)} ${selectedCell?.type==="time"&&selectedCell.date===day.date?"ring-2 ring-gray-900":day.isToday?"ring-2 ring-blue-500":""}`}/>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-2 justify-center text-xs text-gray-400 mb-4">
            <span>Less</span>
            {["bg-gray-100","bg-blue-200","bg-blue-400","bg-blue-600"].map((c,i)=><div key={i} className={`w-4 h-4 rounded-sm ${c}`}/>)}
            <span>More</span>
          </div>

          {/* Selected day detail */}
          <TimelineDetail goals={goals} selectedCell={selectedCell} setSelectedCell={setSelectedCell} getProgressColor={getProgressColor} />
        </>
      )}
    </div>
  </div>);
}

// ─── Main App ───
export default function App(){
  const [data,setData]=useState(initData());const [tab,setTab]=useState("goals");const [selGoalId,setSelGoalId]=useState(null);const [progressGoal,setProgressGoal]=useState(null);const [loaded,setLoaded]=useState(false);

  useEffect(()=>{(async()=>{try{const r=await window.storage.get(STORAGE_KEY);if(r?.value)setData(JSON.parse(r.value));}catch(e){}setLoaded(true);})();},[]);
  useEffect(()=>{if(!loaded)return;(async()=>{try{await window.storage.set(STORAGE_KEY,JSON.stringify(data));}catch(e){}})();},[data,loaded]);

  const addBlock=b=>setData(d=>({...d,scheduleBlocks:[...d.scheduleBlocks,b]}));
  const editBlock=b=>setData(d=>({...d,scheduleBlocks:d.scheduleBlocks.map(x=>x.id===b.id?b:x)}));
  const deleteBlock=id=>setData(d=>({...d,scheduleBlocks:d.scheduleBlocks.filter(x=>x.id!==id)}));
  const addGoal=g=>setData(d=>({...d,goals:[{...g,tasks:g.tasks||[]},...d.goals]}));
  const editGoal=g=>setData(d=>({...d,goals:d.goals.map(x=>x.id===g.id?g:x)}));
  const deleteGoal=id=>{setData(d=>({...d,goals:d.goals.filter(x=>x.id!==id)}));if(selGoalId===id)setSelGoalId(null);};
  const updateProgress=(id,progress,memo)=>{
    setData(d=>({...d,goals:d.goals.map(g=>g.id===id?{...g,progress,updatedAt:new Date().toISOString()}:g),progressHistory:[...(d.progressHistory||[]),{goalId:id,progress,date:new Date().toISOString(),memo}]}));
  };

  const selGoal=data.goals.find(g=>g.id===selGoalId);
  if(!loaded)return<div className="h-screen bg-gray-50 flex items-center justify-center text-gray-400 text-sm">Loading...</div>;

  const tabs=[{id:"schedule",label:"Schedule",icon:I.schedule},{id:"goals",label:"Goals",icon:I.goals},{id:"grid",label:"Grid",icon:I.grid}];

  return(<div className="h-screen bg-gray-50 flex flex-col" style={{maxWidth:"430px",margin:"0 auto"}}>
    <div className="flex-1 overflow-hidden">
      {tab==="goals"&&selGoal?<GoalDetail goal={selGoal} onBack={()=>setSelGoalId(null)} onUpdateGoal={editGoal} onProgressTap={setProgressGoal} progressHistory={data.progressHistory||[]}/>:
      <>{tab==="schedule"&&<ScheduleView blocks={data.scheduleBlocks} onAdd={addBlock} onEdit={editBlock} onDelete={deleteBlock}/>}
        {tab==="goals"&&<GoalsView goals={data.goals} onAdd={addGoal} onEdit={editGoal} onDelete={deleteGoal} onSelect={id=>setSelGoalId(id)}/>}
        {tab==="grid"&&<GridView goals={data.goals} progressHistory={data.progressHistory||[]}/>}
      </>}
    </div>
    <div className="border-t border-gray-200 bg-white flex pb-safe">
      {tabs.map(t=>(<button key={t.id} onClick={()=>{setTab(t.id);if(t.id!=="goals")setSelGoalId(null);}} className={`flex-1 flex flex-col items-center py-2.5 ${tab===t.id?"text-blue-600":"text-gray-400"}`}>{t.icon}<span className="text-xs mt-0.5">{t.label}</span></button>))}
    </div>
    {progressGoal&&<ProgressModal goal={progressGoal} onClose={()=>setProgressGoal(null)} onSave={updateProgress}/>}
    <style>{`@keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}.animate-slideUp{animation:slideUp .25s ease-out}*{-webkit-tap-highlight-color:transparent}input,select,textarea{font-size:16px!important}.pb-safe{padding-bottom:env(safe-area-inset-bottom,8px)}`}</style>
  </div>);
}

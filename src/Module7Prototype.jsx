import { useEffect, useMemo, useRef, useState } from "react";
import { SCRIPT_V26 } from "./script_v26.js";
import { SCRIPT_SECTIONS_V26 } from "./script_sections_v26.js";

const USE_LIVE = import.meta.env.VITE_USE_LIVE_AI === 'true';

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : initialValue; } catch { return initialValue; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }, [key, value]);
  return [value, setValue];
}
function download(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}
function classNames(...c){return c.filter(Boolean).join(' ');}

function Hero({ src, alt, caption }){
  return (<figure className="hero not-prose">
    <img src={src} alt={alt}/>
    {caption&&<figcaption className="px-4 py-2 text-xs text-neutral-600">{caption}</figcaption>}
  </figure>);
}
function Section({ children, title, hero }){
  return (<section aria-labelledby={title?.replace(/\s+/g, "-").toLowerCase()} className="max-w-5xl mx-auto p-4 md:p-8">
    {hero}
    {title && (<h2 id={title?.replace(/\s+/g, "-").toLowerCase()} className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">{title}</h2>)}
    <div className="prose prose-neutral max-w-none">{children}</div>
  </section>);
}
function ResponseBox({ id, label, value, onChange, rows=6, onAskInline }){
  const inputId = `${id}-textarea`;
  return (<div className="my-4" aria-live="polite">
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={inputId} className="block text-sm font-medium">{label}</label>
      {onAskInline && <button type="button" className="px-2 py-1 rounded-lg border text-xs" onClick={()=>onAskInline(`Can you help me complete the '${label}' exercise?`)}>Ask trainer about this</button>}
    </div>
    <textarea id={inputId} value={value} onChange={(e)=>onChange(e.target.value)} rows={rows} className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black"/>
  </div>);
}
function Stepper({ steps, current, setCurrent }){
  const percent = Math.round(((current + 1) / steps.length) * 100);
  return (<div className="sticky top-0 z-10 bg-neutral-50/80 backdrop-blur border-b">
    <div className="max-w-5xl mx-auto p-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="font-medium">Step {current + 1} of {steps.length}</span>
        <span aria-hidden="true">•</span>
        <span className={USE_LIVE ? 'text-green-700' : 'text-neutral-500'}>{USE_LIVE ? 'Live trainer enabled' : 'Demo trainer'}</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className="px-3 py-2 rounded-xl border disabled:opacity-50" onClick={()=>setCurrent((c)=>Math.max(0,c-1))} disabled={current===0}>Back</button>
        <button type="button" className="px-3 py-2 rounded-xl border" onClick={()=>setCurrent((c)=>Math.min(steps.length-1,c+1))}>Next</button>
      </div>
    </div>
    <div className="w-full bg-neutral-200 h-1"><div className="h-1 bg-neutral-800" style={{ width: `${percent}%` }} aria-hidden="true"/></div>
  </div>);
}
function Timer({ seconds=300 }){
  const [remaining,setRemaining]=useState(seconds);
  const [running,setRunning]=useState(false);
  const ref=useRef(null);
  useEffect(()=>{
    if(!running) return;
    ref.current=setInterval(()=>setRemaining(r=>{ if(r<=1){clearInterval(ref.current); return 0;} return r-1;}),1000);
    return ()=>clearInterval(ref.current);
  },[running]);
  const mm=String(Math.floor(remaining/60)).padStart(2,'0');
  const ss=String(remaining%60).padStart(2,'0');
  return (<div className="not-prose flex items-center gap-3 my-3">
    <div className="text-xl font-mono">{mm}:{ss}</div>
    <button className="px-3 py-2 rounded-lg border" onClick={()=>setRunning(true)} disabled={running||remaining===0}>Start</button>
    <button className="px-3 py-2 rounded-lg border" onClick={()=>setRunning(false)} disabled={!running}>Pause</button>
    <button className="px-3 py-2 rounded-lg border" onClick={()=>{setRunning(false); setRemaining(seconds);}}>Reset</button>
  </div>);
}
function ChatPanel({ open, onClose, sectionKey, quickPrompts=[], onAsk, messages }){
  return (<aside className={classNames("fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white border-l shadow-soft transform transition-transform", open?"translate-x-0":"translate-x-full")} role="dialog" aria-label="AI Trainer chat panel">
    <div className="h-full flex flex-col">
      <div className="p-4 border-b flex items-center justify-between">
        <div><h3 className="text-lg font-semibold">Ask the AI Trainer</h3><div className="text-xs mt-1">{import.meta.env.VITE_USE_LIVE_AI==='true' ? 'Live mode' : 'Demo (mocked) mode'}</div></div>
        <button className="px-3 py-2 rounded-lg border" onClick={onClose} aria-label="Close chat">Close</button>
      </div>
      <div className="p-3 border-b">
        <div className="text-xs text-neutral-600">Section: <span className="font-medium">{sectionKey}</span></div>
        {quickPrompts.length>0 && (<div className="mt-2 flex flex-wrap gap-2">{quickPrompts.map((p,i)=>(<button key={i} className="px-2 py-1 rounded-full border text-xs" onClick={()=>onAsk(p)}>{p}</button>))}</div>)}
      </div>
      <div className="flex-1 overflow-auto p-4 space-y-3" aria-live="polite">
        {messages.map((m,i)=>(<div key={i} className={classNames("rounded-xl p-3 border max-w-[85%]", m.role==='user'?"ml-auto bg-neutral-50":"mr-auto bg-white")}>
          <div className="text-xs text-neutral-500 mb-1">{m.role==='user'?'You':'AI Trainer'}</div>
          <div className="text-sm whitespace-pre-wrap">{m.content}</div>
        </div>))}
      </div>
      <ChatInput onAsk={onAsk}/>
    </div>
  </aside>);
}
function ChatInput({ onAsk }){
  const [text,setText]=useState("");
  return (<form className="p-3 border-t flex items-center gap-2" onSubmit={(e)=>{e.preventDefault(); if(!text.trim()) return; onAsk(text.trim()); setText("");}} aria-label="Chat input">
    <label htmlFor="chat-input" className="sr-only">Ask a question</label>
    <input id="chat-input" className="flex-1 border rounded-lg px-3 py-2" value={text} onChange={(e)=>setText(e.target.value)} placeholder="Ask a question…"/>
    <button type="submit" className="px-3 py-2 rounded-lg border">Send</button>
  </form>);
}
function ScriptBlock({ text }){
  if(!text) return null;
  return (<details open className="my-4">
    <summary className="cursor-pointer select-none text-sm text-neutral-600">Show/Hide v2.6 trainer text for this section</summary>
    <article className="prose prose-neutral max-w-none whitespace-pre-wrap mt-2">{text}</article>
  </details>);
}

function mockAnswer(sectionKey, question){
  const lower=question.toLowerCase();
  if(sectionKey==='hobbies'){
    if(lower.includes('ideas')||lower.includes('suggest')) return 'Try one physical (walking group), one creative (sketching), one social (community choir). Book 30-minute tasters this month.';
    if(lower.includes('stuck')||lower.includes('motivation')) return 'Use a 5-minute timer. Brain-dump ideas, pick lowest-effort highest-fun next step, and schedule it this week.';
  }
  if(sectionKey==='travel'){
    if(lower.includes('budget')) return 'House-swaps, off-peak railcards, and 2–3 night micro-breaks. Aim for experience density over distance.';
    return 'List 3 “nearby new” places + 1 dream trip. Put the first nearby visit in the next two weeks.';
  }
  if(sectionKey==='education') return 'Pick one topic and try a low-commitment taster: free mini-course or one-off local talk. Reflect afterwards.';
  if(sectionKey==='entertainment') return 'Balance passive and social; add one live event this month. Booking ahead makes spontaneity work.';
  return 'Anchor choices to the 5 essentials (financial, physical, mental, social, enjoyment). What’s the smallest next step you can take in a week?';
}

export default function Module7Prototype(){
  // notes
  const [travelReflections, setTravelReflections] = usePersistentState('m7.travelReflections','');
  const [travelWorksheet, setTravelWorksheet] = usePersistentState('m7.travelWorksheet','');
  const [travelQuestions, setTravelQuestions] = usePersistentState('m7.travelQuestions','');
  const [educationReflections, setEducationReflections] = usePersistentState('m7.educationReflections','');
  const [educationWorksheet, setEducationWorksheet] = usePersistentState('m7.educationWorksheet','');
  const [educationQuestions, setEducationQuestions] = usePersistentState('m7.educationQuestions','');
  const [hobbiesReflections, setHobbiesReflections] = usePersistentState('m7.hobbiesReflections','');
  const [hobbiesBrainstorm, setHobbiesBrainstorm] = usePersistentState('m7.hobbiesBrainstorm','');
  const [hobbyPortfolioInput, setHobbyPortfolioInput] = usePersistentState('m7.hobbyPortfolioInput','');
  const [current, setCurrent] = usePersistentState('m7.currentStep',0);

  // chat
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = usePersistentState('m7.chatMessages', []);

  const sections = useMemo(()=>[
    { key:'intro', title:'Module 7 – Enjoying Your Time, Your Way',
      hero:<Hero src="/images/hero-framing.png" alt="Countryside sunrise through a window" caption="Your time, your way." />,
      content:(<>
        <div className="card p-4 not-prose mb-6 flex items-center justify-between gap-3">
          <div><h3 className="text-lg font-semibold">Trainer Script – Version 2.6</h3><div className="text-xs text-neutral-600 mt-1">Progress saves locally. Use Export/Import to move between devices.</div></div>
          <div className="flex items-center gap-2">
            <button className="px-3 py-2 rounded-xl border" onClick={()=>setChatOpen(true)}>Ask the AI Trainer</button>
            <button className="px-3 py-2 rounded-xl border" onClick={()=>{
              const data={current,fields:{travelReflections,travelWorksheet,travelQuestions,educationReflections,educationWorksheet,educationQuestions,hobbiesReflections,hobbiesBrainstorm,hobbyPortfolioInput}, messages, exportedAt:new Date().toISOString(), version:"v2.6-photo-images-final2"};
              download("module7-notes.json", JSON.stringify(data,null,2));
            }}>Export</button>
            <label className="px-3 py-2 rounded-xl border cursor-pointer">Import<input type="file" accept="application/json" onChange={(e)=>{
              const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ try{ const d=JSON.parse(r.result); if(typeof d.current==='number') setCurrent(d.current);
                const x=d.fields||{}; if('travelReflections'in x) setTravelReflections(x.travelReflections); if('travelWorksheet'in x) setTravelWorksheet(x.travelWorksheet);
                if('travelQuestions'in x) setTravelQuestions(x.travelQuestions); if('educationReflections'in x) setEducationReflections(x.educationReflections);
                if('educationWorksheet'in x) setEducationWorksheet(x.educationWorksheet); if('educationQuestions'in x) setEducationQuestions(x.educationQuestions);
                if('hobbiesReflections'in x) setHobbiesReflections(x.hobbiesReflections); if('hobbiesBrainstorm'in x) setHobbiesBrainstorm(x.hobbiesBrainstorm);
                if('hobbyPortfolioInput'in x) setHobbyPortfolioInput(x.hobbyPortfolioInput); if(Array.isArray(d.messages)) setMessages(d.messages); alert('Import complete.'); }catch{ alert('Could not import that file.'); } }; r.readAsText(f);
            }} className="sr-only" /></label>
          </div>
        </div>
        <ScriptBlock text={SCRIPT_SECTIONS_V26.intro} />
      </>)
    },
    { key:'framing', title:'Framing the Topic',
      hero:<Hero src="/images/hero-framing.png" alt="Countryside sunrise through a window" caption="Balance structure and spontaneity." />,
      content:(<>
        <ScriptBlock text={SCRIPT_SECTIONS_V26.framing} />
      </>)
    },
    { key:'travel', title:'Travel and Holidays',
      hero:<Hero src="/images/hero-travel.png" alt="Coastal view from a window" caption="Small adventures count." />,
      content:(<>
        <ScriptBlock text={SCRIPT_SECTIONS_V26.travel} />
      </>)
    },
    { key:'travel-input', title:'🟨 Delegate Response Pause',
      hero:null,
      content:(<ResponseBox id="travel-reflections" label="Travel reflections" rows={8} value={travelReflections} onChange={setTravelReflections} onAskInline={(q)=>onAsk('travel', q)} />)
    },
    { key:'travel-exercise', title:'Your notes – Travel Inspiration Worksheet',
      hero:null,
      content:(<ResponseBox id="travel-worksheet" label="Your notes – travel inspiration" rows={8} value={travelWorksheet} onChange={setTravelWorksheet} onAskInline={(q)=>onAsk('travel', q)} />)
    },
    { key:'travel-questions', title:'🟨 Delegate Response Pause',
      hero:null,
      content:(<ResponseBox id="travel-questions" label="Final travel questions or trainer prompts" rows={6} value={travelQuestions} onChange={setTravelQuestions} onAskInline={(q)=>onAsk('travel', q)} />)
    },
    { key:'education', title:'Continuing Education',
      hero:<Hero src="/images/hero-education.png" alt="Calm countryside view" caption="Keep learning, keep curious." />,
      content:(<>
        <ScriptBlock text={SCRIPT_SECTIONS_V26.education} />
      </>)
    },
    { key:'education-input', title:'🟨 Delegate Response Pause',
      hero:null,
      content:(<ResponseBox id="education-reflections" label="Education reflections" rows={8} value={educationReflections} onChange={setEducationReflections} onAskInline={(q)=>onAsk('education', q)} />)
    },
    { key:'education-exercise', title:'Your notes – Learning in Retirement',
      hero:null,
      content:(<ResponseBox id="education-worksheet" label="Your notes – learning" rows={8} value={educationWorksheet} onChange={setEducationWorksheet} onAskInline={(q)=>onAsk('education', q)} />)
    },
    { key:'education-questions', title:'🟨 Delegate Response Pause',
      hero:null,
      content:(<ResponseBox id="education-questions" label="Final education questions or trainer prompts" rows={6} value={educationQuestions} onChange={setEducationQuestions} onAskInline={(q)=>onAsk('education', q)} />)
    },
    { key:'hobbies', title:'Hobbies and Leisure Pursuits',
      hero:<Hero src="/images/hero-hobbies.png" alt="Train window with mountains" caption="Explore, try, play, repeat." />,
      content:(<>
        <ScriptBlock text={SCRIPT_SECTIONS_V26.hobbies} />
        <div className="not-prose mb-3 flex items-center gap-2"><span className="text-sm text-neutral-600">5-minute brainstorm</span><Timer seconds={300} /></div>
      </>)
    },
    { key:'hobbies-input', title:'🟨 Delegate Response Pause',
      hero:null,
      content:(<ResponseBox id="hobbies-reflections" label="Hobbies reflections" rows={8} value={hobbiesReflections} onChange={setHobbiesReflections} onAskInline={(q)=>onAsk('hobbies', q)} />)
    },
    { key:'hobbies-brainstorm', title:'🟨 Delegate Response Pause',
      hero:null,
      content:(<ResponseBox id="hobbies-brainstorm" label="Free brainstorm space" rows={8} value={hobbiesBrainstorm} onChange={setHobbiesBrainstorm} onAskInline={(q)=>onAsk('hobbies', q)} />)
    },
    { key:'hobby-portfolio-input', title:'🟨 Delegate Response Pause',
      hero:null,
      content:(<ResponseBox id="hobby-portfolio-input" label="Portfolio reflections" rows={6} value={hobbyPortfolioInput} onChange={setHobbyPortfolioInput} onAskInline={(q)=>onAsk('hobbies', q)} />)
    },
    { key:'entertainment', title:'Entertainment',
      hero:<Hero src="/images/hero-entertainment.png" alt="Coastal sunset" caption="Fun for fun’s sake." />,
      content:(<>
        <ScriptBlock text={SCRIPT_SECTIONS_V26.entertainment} />
      </>)
    },
    { key:'full-script', title:'Full Trainer Script (v2.6) — Verbatim',
      hero:null,
      content:(<article className="prose prose-neutral max-w-none whitespace-pre-wrap">{SCRIPT_V26}</article>)
    },
    { key:'final', title:'Final Reflection and Next Steps',
      hero:null,
      content:(<>
        <ScriptBlock text={SCRIPT_SECTIONS_V26.final} />
      </>)
    },
  ], [travelReflections,travelWorksheet,travelQuestions,educationReflections,educationWorksheet,educationQuestions,hobbiesReflections,hobbiesBrainstorm,hobbyPortfolioInput]);

  const percent = Math.round(((current + 1) / sections.length) * 100);

  async function onAsk(sectionKey, text){
    setChatOpen(true);
    setMessages(prev=>[...prev,{ role:'user', content:`[${sectionKey}] ${text}`, t:Date.now(), sec:sectionKey }]);
    if (USE_LIVE) {
      try {
        const system = "You are a friendly retirement course trainer. Be concise, practical and encouraging. Where useful, reference the 5 essentials and the 9-box model.";
        const r = await fetch('/api/chat', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ messages: [{role:'user', content: text}], system }) });
        const data = await r.json();
        const reply = data?.reply || "Sorry — no reply received.";
        setMessages(prev=>[...prev,{ role:'assistant', content: reply, t:Date.now(), sec:sectionKey }]);
        return;
      } catch (e) {
        setMessages(prev=>[...prev,{ role:'assistant', content: 'Live mode failed — falling back to demo replies.', t:Date.now(), sec:sectionKey }]);
      }
    }
    const reply = 'Okay — let’s think about the next small step.';
    setTimeout(()=>setMessages(prev=>[...prev,{ role:'assistant', content: reply, t:Date.now(), sec:sectionKey }]), 200);
  }

  return (<main id="main" className="min-h-screen text-neutral-900">
    <header className="max-w-5xl mx-auto p-4 md:p-8" role="banner">
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Retirement Lifestyle — Module 7 (Photo Banners)</h1>
      <p className="mt-2 text-sm">{import.meta.env.VITE_USE_LIVE_AI==='true' ? 'Live trainer enabled' : 'Demo trainer (no key needed)'}</p>
      <div className="mt-3 flex items-center gap-2 not-prose">
        <button className="px-3 py-2 rounded-xl border" onClick={()=>{ localStorage.clear(); window.location.reload(); }}>Clear all saved notes</button>
        <button className="px-3 py-2 rounded-xl border" onClick={()=>setChatOpen(true)}>Ask the AI Trainer</button>
      </div>
    </header>

    <Stepper steps={sections} current={current} setCurrent={setCurrent} />

    {sections.map((s, idx)=> idx===current ? (<Section key={s.key} title={s.title} hero={s.hero}>{s.content}</Section>) : null)}

    <nav className="max-w-5xl mx-auto p-4 md:p-8 flex items-center justify-between">
      <button type="button" className="px-4 py-2 rounded-xl border disabled:opacity-50" onClick={()=>setCurrent((c)=>Math.max(0,c-1))} disabled={current===0}>Back</button>
      <div className="text-xs text-neutral-600">{percent}% complete</div>
      <button type="button" className="px-4 py-2 rounded-xl border" onClick={()=>setCurrent((c)=>Math.min(sections.length-1,c+1))}>Next</button>
    </nav>

    {/* Floating Ask button */}
    <button className="fab px-4 py-3 rounded-full shadow-soft border bg-white" onClick={()=>setChatOpen(true)} aria-label="Ask the trainer">💬 Ask Trainer</button>

    <footer className="max-w-5xl mx-auto p-4 md:p-8 text-xs text-neutral-600" role="contentinfo">
      <p>© {new Date().getFullYear()} Retirement Lifestyle Course – Prototype. For internal review & testing.</p>
    </footer>

    <ChatPanel
      open={chatOpen}
      onClose={()=>setChatOpen(false)}
      sectionKey={sections[current]?.key||'intro'}
      quickPrompts={{
        intro:["What should I expect?","How does the 9-box help?"],
        framing:["Structure vs flexibility?","What if my partner is working?"],
        travel:["Low-cost trip ideas?","Plan short breaks?"],
        education:["Beginner-friendly courses?","Online vs in-person?"],
        hobbies:["Give me 10 hobby ideas","How do I start if I’m stuck?"],
        entertainment:["Passive vs social mix?","Plan spontaneity?"],
        'full-script':["Where is the exercise?","How should I pace this?"],
        final:["Next week’s actions?","Keep momentum?"],
      }[sections[current]?.key] || []}
      onAsk={(q)=>onAsk(sections[current]?.key||'intro', q)}
      messages={messages}
    />
  </main>);
}

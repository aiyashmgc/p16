/* MGC Pricing v14 - single-file logic */
(() => {
  // ---------- Utilities ----------
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const fmt = n => isFinite(n) ? n.toLocaleString(undefined,{maximumFractionDigits:2}) : '0';
  const toNum = v => {
    const x = parseFloat(v);
    return isNaN(x) ? 0 : x;
  };
  const deepClone = obj => JSON.parse(JSON.stringify(obj));
  const debounce = (fn, ms=800) => {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  };

  // ---------- Constants ----------
  const WORK_TYPES = ["Slab","Height Roof","Single Side","Double Side","Putty/Paint"];
  const CATEGORIES = {
    "Gypsum Related":["Gypsum Board (each)","GI Channel (piece)","Gypsum Screws (1000 pcs)","Hilty Screw (piece)","Wall Plug (piece)","Rivet Screws (boxes)"],
    "Paint Related":["Putty Pack","Wall Filler (20L)","Primer (20L)","Finish Paint (20L)","Roller / Consumables (piece)","Paint Brush (piece)"],
    "Other":["L Channel"]
  };
  const UNIT_MAP = {
    "Gypsum Board (each)":"each",
    "GI Channel (piece)":"piece",
    "Gypsum Screws (1000 pcs)":"box",
    "Hilty Screw (piece)":"piece",
    "Wall Plug (piece)":"piece",
    "Rivet Screws (boxes)":"box",
    "Putty Pack":"pack",
    "Wall Filler (20L)":"can",
    "Primer (20L)":"can",
    "Finish Paint (20L)":"can",
    "L Channel":"piece",
    "Roller / Consumables (piece)":"piece",
    "Paint Brush (piece)":"piece"
  };

  const DEFAULT_UNIT_PRICES = {
    "Gypsum Board (each)": 2700,
    "Wall Filler (20L)": 7500,
    "Wall Plug (piece)": 1,
    "Primer (20L)": 0,
    "GI Channel (piece)": 265,
    "Gypsum Screws (1000 pcs)": 1600,
    "Rivet Screws (boxes)": 1750,
    "Finish Paint (20L)": 22000,
    "Putty Pack": 665,
    "Hilty Screw (piece)": 3.65,
    "L Channel": 150,
    "Roller / Consumables (piece)": 1100,
    "Paint Brush (piece)": 550
  };

  const DEFAULT_MANUAL_QTY = {
    "L Channel": { unit: "piece", unitPrice: 150, qty: 0 },
    "Roller / Consumables (piece)": { unit: "piece", unitPrice: 1100, qty: 0 },
    "Paint Brush (piece)": { unit: "piece", unitPrice: 550, qty: 0 }
  };

  const DEFAULT_LABOUR = {
    "Slab": { gypsum: 120, paint: 40 },
    "Height Roof": { gypsum: 130, paint: 40 },
    "Single Side": { gypsum: 120, paint: 40 },
    "Double Side": { gypsum: 180, paint: 40 },
    "Putty/Paint": { gypsum: 0, paint: 40 }
  };

  // Rounding keywords: "Round upto pack" => 'pack', "Round up" => 'up', "-" => 'none'
  const DEFAULT_COEFFS = [
    ["Slab","Gypsum Board (each)",0.03125,5,"pack",2],
    ["Slab","GI Channel (piece)",0.25,5,"pack",20],
    ["Slab","Putty Pack",0.0125,1,"pack",1],
    ["Slab","Wall Filler (20L)",0.0004,0,"up",1],
    ["Slab","Gypsum Screws (1000 pcs)",0.001,0,"up",1],
    ["Slab","Hilty Screw (piece)",0.25,0,"pack",50],
    ["Slab","Wall Plug (piece)",0.25,0,"pack",50],
    ["Slab","Rivet Screws (boxes)",0.001,0,"pack",1],
    ["Slab","Primer (20L)",0,0,"none",0],
    ["Slab","Finish Paint (20L)",0,0,"none",0],

    ["Height Roof","Gypsum Board (each)",0.03125,5,"pack",2],
    ["Height Roof","GI Channel (piece)",0.375,5,"pack",20],
    ["Height Roof","Putty Pack",0.0125,1,"pack",1],
    ["Height Roof","Wall Filler (20L)",0.0004,0,"up",1],
    ["Height Roof","Gypsum Screws (1000 pcs)",0.001,0,"up",1],
    ["Height Roof","Hilty Screw (piece)",0.375,0,"pack",50],
    ["Height Roof","Wall Plug (piece)",0.375,0,"pack",50],
    ["Height Roof","Rivet Screws (boxes)",0.002,0,"pack",1],
    ["Height Roof","Primer (20L)",0,0,"none",0],
    ["Height Roof","Finish Paint (20L)",0,0,"none",0],

    ["Single Side","Gypsum Board (each)",0.03125,5,"pack",2],
    ["Single Side","GI Channel (piece)",0.21875,5,"pack",20],
    ["Single Side","Putty Pack",0.0125,1,"pack",1],
    ["Single Side","Wall Filler (20L)",0.0004,0,"up",1],
    ["Single Side","Gypsum Screws (1000 pcs)",0.001,0,"up",1],
    ["Single Side","Hilty Screw (piece)",0.25,0,"pack",50],
    ["Single Side","Wall Plug (piece)",0.25,0,"pack",50],
    ["Single Side","Rivet Screws (boxes)",0.0007,0,"pack",1],
    ["Single Side","Primer (20L)",0,0,"none",0],
    ["Single Side","Finish Paint (20L)",0,0,"none",0],

    ["Double Side","Gypsum Board (each)",0.0625,5,"pack",2],
    ["Double Side","GI Channel (piece)",0.21875,5,"pack",20],
    ["Double Side","Putty Pack",0.025,1,"pack",1],
    ["Double Side","Wall Filler (20L)",0.0008,0,"up",1],
    ["Double Side","Gypsum Screws (1000 pcs)",0.002,0,"up",1],
    ["Double Side","Hilty Screw (piece)",0.35,0,"pack",50],
    ["Double Side","Wall Plug (piece)",0.35,0,"pack",50],
    ["Double Side","Rivet Screws (boxes)",0.00105,0,"pack",1],
    ["Double Side","Primer (20L)",0,0,"none",0],
    ["Double Side","Finish Paint (20L)",0,0,"none",0],

    ["Putty/Paint","Gypsum Board (each)",0,5,"pack",0],
    ["Putty/Paint","GI Channel (piece)",0,5,"pack",0],
    ["Putty/Paint","Putty Pack",0.0125,1,"pack",1],
    ["Putty/Paint","Wall Filler (20L)",0.0004,0,"up",1],
    ["Putty/Paint","Gypsum Screws (1000 pcs)",0,0,"up",0],
    ["Putty/Paint","Hilty Screw (piece)",0,0,"pack",0],
    ["Putty/Paint","Wall Plug (piece)",0,0,"pack",0],
    ["Putty/Paint","Rivet Screws (boxes)",0,0,"pack",0],
    ["Putty/Paint","Primer (20L)",0,0,"none",0],
    ["Putty/Paint","Finish Paint (20L)",1.5,0,"up",1]
  ];

  const DEFAULT_EXPENSES = {
    transportPerTrip: 5000,
    dailyExpenses: 2500,
    otherLumpSum: 25000, // will be auto-updated from sqft * 25 as a starting estimate
    teams: 1,
    pricePerSqft: 0,
    profitMargin: 25,
    daysOverride: 0
  };

  // Day estimation: d = ceil( a * sqft^b / max(1,teams) ), with (1000->5 days, 5800->18 days)
  const DAY_A = 0.03257612259863666;
  const DAY_B = 0.7286902045221184;

  function estimateDays(totalSqft, teams=1){
    const raw = DAY_A * Math.pow(Math.max(0,totalSqft), DAY_B) / Math.max(1, teams||1);
    const d = Math.max(1, Math.ceil(raw));
    return d;
  }

  function tripsByArea(totalSqft){
    if (totalSqft <= 1000) return 1;
    if (totalSqft <= 3000) return 3;
    if (totalSqft <= 6000) return 4;
    if (totalSqft <= 10000) return 6;
    return Math.ceil((totalSqft - 10000) / 2500) + 6;
  }

  // ---------- Storage (projects are isolated) ----------
  const LS_KEY = "mgc_projects_v14";
  let state = {
    projects: [], // [{id, name, data}]
    currentId: null
  };

  function loadState(){
    const raw = localStorage.getItem(LS_KEY);
    if (raw){
      try { state = JSON.parse(raw); } catch{}
    }
    if (!state.projects || !state.projects.length){
      const p = createNewProject("Project 1");
      state.projects = [p];
      state.currentId = p.id;
      saveState();
    }
  }
  function saveState(){ localStorage.setItem(LS_KEY, JSON.stringify(state)); }
  const autosave = debounce(saveState, 1000);

  function createNewProject(name){
    return {
      id: "p_"+Math.random().toString(36).slice(2,9),
      name: name || "Untitled",
      data: {
        unitPrices: deepClone(DEFAULT_UNIT_PRICES),
        manualQty: deepClone(DEFAULT_MANUAL_QTY), // project-wide
        labour: deepClone(DEFAULT_LABOUR),        // project-specific
        coeffs: deepClone(DEFAULT_COEFFS),        // project-specific
        expenses: deepClone(DEFAULT_EXPENSES),    // project-specific
        areas: []                                  // [{id,name,type,sqft,extraCost}]
      }
    };
  }

  function cloneProject(base){
    const cloned = deepClone(base);
    cloned.id = "p_"+Math.random().toString(36).slice(2,9);
    cloned.name = base.name + " (Copy)";
    return cloned;
  }

  function currentProject(){
    return state.projects.find(p => p.id === state.currentId);
  }

  // ---------- Rendering ----------
  function renderProjectsUI(){
    const sel = $("#projectSelect");
    sel.innerHTML = "";
    state.projects.forEach(p => {
      const opt = document.createElement("option");
      opt.value = p.id; opt.textContent = p.name;
      sel.appendChild(opt);
    });
    if (!state.currentId) state.currentId = state.projects[0].id;
    sel.value = state.currentId;
  }

  function renderAll(){
    const proj = currentProject();
    if (!proj) return;
    renderUnitPrices(proj);
    renderManualItems(proj);
    renderAreaTypes();
    renderAreasTable(proj);
    renderExpenses(proj);
    renderPricingInputs(proj);
    renderFormulaModal(proj);
    computeAndRender(proj);
  }

  function renderUnitPrices(proj){
    const wrap = $("#unitPricesGrids");
    wrap.innerHTML = "";
    Object.entries(CATEGORIES).forEach(([cat, items]) => {
      const card = document.createElement("div");
      card.className = "card";
      const h = document.createElement("h4");
      h.textContent = cat;
      card.appendChild(h);
      items.filter(it => proj.data.unitPrices[it]!=null).forEach(it => {
        const row = document.createElement("div");
        row.className = "row";
        const lab = document.createElement("label"); lab.textContent = it + " — Unit: " + (UNIT_MAP[it]||"");
        const inp = document.createElement("input"); inp.type = "number"; inp.step = "0.01";
        inp.value = proj.data.unitPrices[it] ?? 0;
        inp.addEventListener("input", () => { proj.data.unitPrices[it] = toNum(inp.value); autosave(); computeAndRender(proj); });
        row.append(lab, inp); card.appendChild(row);
      });
      wrap.appendChild(card);
    });
  }

  function renderManualItems(proj){
    const tb = $("#manualItemsTable tbody");
    tb.innerHTML = "";
    Object.entries(proj.data.manualQty).forEach(([item, obj]) => {
      const tr = document.createElement("tr");
      const name = document.createElement("td"); name.className="sticky-left"; name.textContent = item;
      const unit = document.createElement("td"); unit.textContent = obj.unit||"";
      const price = document.createElement("td"); price.className="num";
      const qty = document.createElement("td"); qty.className="num";
      const cost = document.createElement("td"); cost.className="num";
      const pInp = document.createElement("input"); pInp.type="number"; pInp.step="0.01"; pInp.value=obj.unitPrice||0;
      const qInp = document.createElement("input"); qInp.type="number"; qInp.step="1"; qInp.min="0"; qInp.value=obj.qty||0;
      pInp.addEventListener("input",()=>{ obj.unitPrice = toNum(pInp.value); autosave(); computeAndRender(proj); });
      qInp.addEventListener("input",()=>{ obj.qty = toNum(qInp.value); autosave(); computeAndRender(proj); });
      price.appendChild(pInp); qty.appendChild(qInp);
      tr.append(name, unit, price, qty, cost);
      tb.appendChild(tr);
    });
  }

  function renderAreaTypes(){
    const sel = $("#newAreaType");
    sel.innerHTML = "";
    WORK_TYPES.forEach(w => { const o=document.createElement("option"); o.value=w; o.textContent=w; sel.appendChild(o); });
  }

  function renderAreasTable(proj){
    const tb = $("#areasTable tbody");
    tb.innerHTML = "";
    proj.data.areas.forEach(a => {
      const tr = document.createElement("tr");
      const name = document.createElement("td");
      const type = document.createElement("td");
      const sqft = document.createElement("td"); sqft.className="num";
      const extra = document.createElement("td"); extra.className="num";
      const actions = document.createElement("td");

      const nameInp = document.createElement("input"); nameInp.value = a.name || "";
      nameInp.addEventListener("input", ()=>{ a.name = nameInp.value; autosave(); });
      const typeSel = document.createElement("select");
      WORK_TYPES.forEach(w => { const o=document.createElement("option"); o.value=w; o.textContent=w; typeSel.appendChild(o); });
      typeSel.value = a.type;
      typeSel.addEventListener("change", ()=>{ a.type = typeSel.value; autosave(); computeAndRender(proj); });
      const sqftInp = document.createElement("input"); sqftInp.type="number"; sqftInp.step="0.01"; sqftInp.min="0"; sqftInp.value=a.sqft||0;
      sqftInp.addEventListener("input", ()=>{ a.sqft = toNum(sqftInp.value); autosave(); computeAndRender(proj); });
      const extraInp = document.createElement("input"); extraInp.type="number"; extraInp.step="0.01"; extraInp.min="0"; extraInp.value=a.extraCost||0;
      extraInp.addEventListener("input", ()=>{ a.extraCost = toNum(extraInp.value); autosave(); computeAndRender(proj); });

      const delBtn = document.createElement("button"); delBtn.className="btn btn-danger small"; delBtn.textContent="Remove";
      delBtn.addEventListener("click", ()=>{
        proj.data.areas = proj.data.areas.filter(x => x.id !== a.id);
        autosave(); renderAll();
      });

      name.appendChild(nameInp);
      type.appendChild(typeSel);
      sqft.appendChild(sqftInp);
      extra.appendChild(extraInp);
      actions.appendChild(delBtn);
      tr.append(name, type, sqft, extra, actions);
      tb.appendChild(tr);
    });
  }

  function renderExpenses(proj){
    const ex = proj.data.expenses;
    $("#teamsInput").value = ex.teams || 1;
    $("#daysOverride").value = ex.daysOverride || 0;
    $("#transportPerTrip").value = ex.transportPerTrip || 0;
    $("#dailyExpenses").value = ex.dailyExpenses || 0;
    $("#otherLumpSum").value = ex.otherLumpSum || 0;
    $("#pricePerSqft").value = ex.pricePerSqft || 0;
    $("#profitMargin").value = ex.profitMargin || 0;
  }

  function renderPricingInputs(proj){
    // listeners
    $("#teamsInput").oninput = e => { proj.data.expenses.teams = Math.max(1, toNum(e.target.value)); autosave(); computeAndRender(proj); };
    $("#daysOverride").oninput = e => { proj.data.expenses.daysOverride = Math.max(0, toNum(e.target.value)); autosave(); computeAndRender(proj); };
    $("#transportPerTrip").oninput = e => { proj.data.expenses.transportPerTrip = Math.max(0, toNum(e.target.value)); autosave(); computeAndRender(proj); };
    $("#dailyExpenses").oninput = e => { proj.data.expenses.dailyExpenses = Math.max(0, toNum(e.target.value)); autosave(); computeAndRender(proj); };
    $("#otherLumpSum").oninput = e => { proj.data.expenses.otherLumpSum = Math.max(0, toNum(e.target.value)); autosave(); computeAndRender(proj); };

    // Two-way linkage: pricePerSqft & profitMargin
    $("#pricePerSqft").oninput = e => {
      proj.data.expenses.pricePerSqft = Math.max(0, toNum(e.target.value));
      proj.data._lastEdited = "pps";
      autosave(); computeAndRender(proj);
    };
    $("#profitMargin").oninput = e => {
      proj.data.expenses.profitMargin = Math.max(0, toNum(e.target.value));
      proj.data._lastEdited = "margin";
      autosave(); computeAndRender(proj);
    };
  }

  function renderFormulaModal(proj){
    // open/close
    $("#openFormulaBtn").onclick = () => { $("#formulaModal").classList.remove("hidden"); };
    $("#closeFormulaBtn").onclick = () => { $("#formulaModal").classList.add("hidden"); };

    // labour table
    const lt = $("#labourTable tbody"); lt.innerHTML = "";
    WORK_TYPES.forEach(w => {
      const tr = document.createElement("tr");
      const tdW = document.createElement("td"); tdW.textContent = w;
      const tdG = document.createElement("td"); tdG.className="num";
      const tdP = document.createElement("td"); tdP.className="num";
      const g = document.createElement("input"); g.type="number"; g.step="0.01"; g.value = proj.data.labour[w]?.gypsum ?? 0;
      const p = document.createElement("input"); p.type="number"; p.step="0.01"; p.value = proj.data.labour[w]?.paint ?? 0;
      g.oninput = () => { proj.data.labour[w] = proj.data.labour[w]||{}; proj.data.labour[w].gypsum = toNum(g.value); autosave(); computeAndRender(proj); };
      p.oninput = () => { proj.data.labour[w] = proj.data.labour[w]||{}; proj.data.labour[w].paint = toNum(p.value); autosave(); computeAndRender(proj); };
      tdG.appendChild(g); tdP.appendChild(p);
      tr.append(tdW, tdG, tdP); lt.appendChild(tr);
    });

    // coeffs table
    const ct = $("#coeffTable tbody"); ct.innerHTML = "";
    proj.data.coeffs.forEach((row, idx) => {
      const [work,item,coeff,waste,rounding,pack] = row;
      const tr = document.createElement("tr");
      const tdW = document.createElement("td"); tdW.textContent = work;
      const tdI = document.createElement("td"); tdI.textContent = item;
      const tdC = document.createElement("td"); tdC.className="num";
      const tdWa = document.createElement("td"); tdWa.className="num";
      const tdR = document.createElement("td");
      const tdP = document.createElement("td"); tdP.className="num";

      const c = document.createElement("input"); c.type="number"; c.step="0.00001"; c.value=coeff;
      const w = document.createElement("input"); w.type="number"; w.step="0.01"; w.value=waste;
      const r = document.createElement("select");
      ["none","up","pack"].forEach(k => { const o=document.createElement("option"); o.value=k; o.textContent=k; r.appendChild(o); });
      r.value = rounding;
      const psize = document.createElement("input"); psize.type="number"; psize.step="0.01"; psize.min="0"; psize.value=pack;

      c.oninput = ()=>{ proj.data.coeffs[idx][2]=toNum(c.value); autosave(); computeAndRender(proj); };
      w.oninput = ()=>{ proj.data.coeffs[idx][3]=toNum(w.value); autosave(); computeAndRender(proj); };
      r.onchange = ()=>{ proj.data.coeffs[idx][4]=r.value; autosave(); computeAndRender(proj); };
      psize.oninput = ()=>{ proj.data.coeffs[idx][5]=toNum(psize.value); autosave(); computeAndRender(proj); };

      tdC.appendChild(c); tdWa.appendChild(w); tdR.appendChild(r); tdP.appendChild(psize);
      tr.append(tdW, tdI, tdC, tdWa, tdR, tdP); ct.appendChild(tr);
    });
  }

  // ---------- Computation ----------
  function coeffFor(proj, work, item){
    const row = proj.data.coeffs.find(r => r[0]===work && r[1]===item);
    if (!row) return {coeff:0,waste:0,rounding:"none",pack:0};
    return {coeff:row[2], waste:row[3], rounding:row[4], pack:row[5]};
  }
  function roundQty(q, rounding, pack){
    if (!isFinite(q) || q<=0) return 0;
    if (rounding==="none") return q;
    if (rounding==="up") return Math.ceil(q);
    if (rounding==="pack"){
      const p = pack>0 ? pack : 1;
      return Math.ceil(q / p) * p;
    }
    return q;
  }

  function compute(proj){
    const data = proj.data;
    const areas = data.areas;
    const unitPrices = data.unitPrices;
    const labour = data.labour;

    const totalSqft = areas.reduce((s,a)=>s+toNum(a.sqft),0);
    // Default otherLumpSum if zero -> 25 * totalSqft
    if (!data.expenses.otherLumpSum || data.expenses.otherLumpSum===0){
      data.expenses.otherLumpSum = Math.round(totalSqft * 25);
    }

    const teams = Math.max(1, toNum(data.expenses.teams||1));
    const autoDays = estimateDays(totalSqft, teams);
    const days = Math.max(1, toNum(data.expenses.daysOverride||0) || autoDays);
    const trips = tripsByArea(totalSqft);

    // Update UI fields
    $("#autoDays").value = autoDays;
    $("#transportTrips").value = trips;

    // Per-area material & labour computation
    const materialItems = Object.keys(unitPrices).filter(k => !["L Channel","Roller / Consumables (piece)","Paint Brush (piece)"].includes(k));
    const perArea = areas.map(a => {
      const m = {}; // item -> {qty, cost}
      materialItems.forEach(item => {
        const {coeff,waste,rounding,pack} = coeffFor(proj, a.type, item);
        const base = toNum(a.sqft) * toNum(coeff);
        const withWaste = base * (1 + toNum(waste)/100);
        const qty = roundQty(withWaste, rounding, pack);
        const cost = qty * (unitPrices[item]||0);
        m[item] = { qty, cost };
      });
      const labG = (labour[a.type]?.gypsum||0) * toNum(a.sqft);
      const labP = (labour[a.type]?.paint||0) * toNum(a.sqft);
      const extra = toNum(a.extraCost);

      return { id:a.id, name:a.name, type:a.type, sqft:toNum(a.sqft), m, labG, labP, extra };
    });

    // Board cost share (for allocation)
    const boardTotals = perArea.map(x => x.m["Gypsum Board (each)"]?.cost || 0);
    const boardSum = boardTotals.reduce((s,v)=>s+v,0);
    const fallbackWeights = perArea.map(x => x.sqft);
    const fallbackSum = fallbackWeights.reduce((s,v)=>s+v,0);
    function weight(i){
      if (boardSum>0) return boardTotals[i] / boardSum;
      if (fallbackSum>0) return fallbackWeights[i] / fallbackSum;
      return 0;
    }

    // Project-wide items
    const manual = data.manualQty;
    const manualTotal = Object.values(manual).reduce((s,obj)=> s + toNum(obj.unitPrice)*toNum(obj.qty), 0);
    const manualAlloc = perArea.map((_,i)=> manualTotal*weight(i));

    const transportTotal = toNum(data.expenses.transportPerTrip)*trips;
    const dailyTotal = toNum(data.expenses.dailyExpenses) * days;
    const otherTotal = toNum(data.expenses.otherLumpSum);

    const transportAlloc = perArea.map((_,i)=> transportTotal*weight(i));
    const dailyAlloc = perArea.map((_,i)=> dailyTotal*weight(i));
    const otherAlloc = perArea.map((_,i)=> otherTotal*weight(i));

    // Per-area totals
    const areaTotals = perArea.map((a, i) => {
      const materialsCost = Object.values(a.m).reduce((s,mc)=>s+toNum(mc.cost),0);
      const total = materialsCost + a.labG + a.labP + a.extra + manualAlloc[i] + transportAlloc[i] + dailyAlloc[i] + otherAlloc[i];
      return { materialsCost, total };
    });

    const totalCost = areaTotals.reduce((s,x)=>s+x.total,0);

    // Price/Margin linkage
    let pricePerSqft = toNum(data.expenses.pricePerSqft);
    let margin = toNum(data.expenses.profitMargin);
    if (data._lastEdited === "pps"){
      // compute margin from price
      const sell = pricePerSqft * totalSqft;
      margin = totalCost>0 ? ((sell-totalCost)/totalCost)*100 : 0;
      data.expenses.profitMargin = margin;
    } else {
      // compute price from margin
      const sell = totalCost * (1 + margin/100);
      pricePerSqft = totalSqft>0 ? sell / totalSqft : 0;
      data.expenses.pricePerSqft = pricePerSqft;
    }

    const sellTotal = pricePerSqft * totalSqft;
    const profit = sellTotal - totalCost;
    const marginCalc = totalCost>0 ? (profit/totalCost)*100 : 0;

    // Area summary (with editable pps & margin per area)
    const perAreaPricePerSqft = pricePerSqft; // use global by default
    const areaSummary = perArea.map((a,i)=>{
      const price = perAreaPricePerSqft;
      const sell = price * a.sqft;
      const profit = sell - areaTotals[i].total;
      const margin = areaTotals[i].total>0 ? (profit/areaTotals[i].total)*100 : 0;
      return { ...a, totalCost: areaTotals[i].total, pricePerSqft: price, sell, profit, margin };
    });

    // Area components table rows
    const compNames = [
      ...materialItems,
      "Gypsum Labour",
      "Putty/Paint Labour",
      "Manual Items (allocated)",
      "Transport (allocated)",
      "Daily Expenses (allocated)",
      "Other Costs (allocated)",
      "Area Extra"
    ];
    const rows = compNames.map(name => {
      const arr = perArea.map((a,i)=>{
        switch(name){
          case "Gypsum Labour": return a.labG;
          case "Putty/Paint Labour": return a.labP;
          case "Manual Items (allocated)": return manualAlloc[i];
          case "Transport (allocated)": return transportAlloc[i];
          case "Daily Expenses (allocated)": return dailyAlloc[i];
          case "Other Costs (allocated)": return otherAlloc[i];
          case "Area Extra": return a.extra;
          default: return a.m[name]?.cost || 0;
        }
      });
      const sum = arr.reduce((s,v)=>s+v,0);
      return { name, arr, sum };
    });

    // Hide components with zero total
    const visibleRows = rows.filter(r => Math.round(r.sum) !== 0);

    // Purchase summary (rounded quantities)
    const purchaseRows = [];
    // Add manual items as-is (quantities are manual)
    Object.entries(manual).forEach(([item, obj])=>{
      if (toNum(obj.qty)>0 || toNum(obj.unitPrice)>0){
        purchaseRows.push({
          category: Object.entries(CATEGORIES).find(([c,items])=>items.includes(item))?.[0] || "Other",
          item, qty: toNum(obj.qty), unit: obj.unit||"", unitPrice: toNum(obj.unitPrice),
          total: toNum(obj.qty)*toNum(obj.unitPrice)
        });
      }
    });
    // Add material items from coefficient calc (sum of rounded qty for all areas)
    materialItems.forEach(item => {
      let sumQty = 0;
      areas.forEach((a)=>{
        const {coeff,waste,rounding,pack} = coeffFor(proj, a.type, item);
        const base = toNum(a.sqft) * toNum(coeff);
        const withWaste = base * (1 + toNum(waste)/100);
        const qty = roundQty(withWaste, rounding, pack);
        sumQty += qty;
      });
      const unitPrice = unitPrices[item]||0;
      const total = sumQty * unitPrice;
      if (Math.round(total) !== 0 || Math.round(sumQty)!==0){
        purchaseRows.push({
          category: Object.entries(CATEGORIES).find(([c,items])=>items.includes(item))?.[0] || "Other",
          item, qty: sumQty, unit: UNIT_MAP[item]||"", unitPrice, total
        });
      }
    });
    purchaseRows.sort((a,b)=> (a.category||"").localeCompare(b.category||"")
      || (a.item||"").localeCompare(b.item||""));

    const purchaseTotal = purchaseRows.reduce((s,x)=>s+x.total,0);

    return {
      totalSqft, autoDays, days, trips,
      perArea, areaTotals, totalCost,
      pricePerSqft, sellTotal, profit, marginCalc,
      areaSummary, rows: visibleRows, purchaseRows, purchaseTotal,
      manualItemsTotal: manualTotal,
      totals: {
        materials: perArea.reduce((s,a)=> s + Object.values(a.m).reduce((ss,mc)=>ss+mc.cost,0), 0),
        labour: perArea.reduce((s,a)=> s + a.labG + a.labP, 0),
        manual: manualTotal,
        transport: transportTotal,
        daily: dailyTotal,
        other: otherTotal
      }
    };
  }

  function computeAndRender(proj){
    const model = compute(proj);
    // Pricing summary table
    const ps = $("#pricingSummary tbody");
    ps.innerHTML = "";
    const rows = [
      ["Total SqFt", model.totalSqft],
      ["Auto Days (rounded)", model.autoDays],
      ["Days Used", model.days],
      ["Estimated Trips", model.trips],
      ["Total Cost (Rs.)", model.totalCost],
      ["Price / SqFt (Rs.)", proj.data.expenses.pricePerSqft],
      ["Selling Total (Rs.)", model.sellTotal],
      ["Profit (Rs.)", model.profit],
      ["Margin %", model.marginCalc]
    ];
    rows.forEach(([k,v])=>{
      const tr = document.createElement("tr");
      const a = document.createElement("td"); a.className="sticky-left"; a.textContent=k;
      const b = document.createElement("td"); b.className="num"; b.textContent = fmt(v);
      tr.append(a,b); ps.appendChild(tr);
    });
    $("#manualItemsTotal").textContent = fmt(model.manualItemsTotal);

    // Area summary table
    const as = $("#areaSummary tbody");
    as.innerHTML = "";
    let sumSq=0,sumCost=0,sumSell=0,sumProfit=0;
    model.areaSummary.forEach(r => {
      sumSq += r.sqft; sumCost += r.totalCost; sumSell += r.sell; sumProfit += r.profit;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${r.name||""}</td>
        <td>${r.type}</td>
        <td class="num">${fmt(r.sqft)}</td>
        <td class="num">${fmt(r.totalCost)}</td>
        <td class="num"><input type="number" step="0.01" value="${r.pricePerSqft}"/></td>
        <td class="num">${fmt(r.sell)}</td>
        <td class="num">${fmt(r.profit)}</td>
        <td class="num">${fmt(r.margin)}</td>
      `;
      // price per sqft per-area edit: keeps it independent for that area only
      const ppsInput = tr.querySelector("input");
      ppsInput.addEventListener("input", () => {
        const pps = toNum(ppsInput.value);
        // recompute only this area row sell/profit/margin on the fly
        const sell = pps * r.sqft;
        const profit = sell - r.totalCost;
        const margin = r.totalCost>0 ? (profit/r.totalCost)*100 : 0;
        tr.children[5].textContent = fmt(sell);
        tr.children[6].textContent = fmt(profit);
        tr.children[7].textContent = fmt(margin);
        // Update totals preview
        const deltaSell = sell - r.sell;
        const deltaProfit = profit - r.profit;
        sumSell += deltaSell; sumProfit += deltaProfit;
        $("#areaSumSell").textContent = fmt(sumSell);
        $("#areaSumProfit").textContent = fmt(sumProfit);
        $("#areaSumMargin").textContent = fmt(sumCost>0 ? (sumProfit/sumCost)*100 : 0);
      });
      as.appendChild(tr);
    });
    $("#areaSumSqft").textContent = fmt(sumSq);
    $("#areaSumCost").textContent = fmt(sumCost);
    $("#areaSumSell").textContent = fmt(sumSell);
    $("#areaSumProfit").textContent = fmt(sumProfit);
    $("#areaSumMargin").textContent = fmt(sumCost>0 ? (sumProfit/sumCost)*100 : 0);

    // Area Components dynamic columns
    const head = $("#actHeadRow"); head.innerHTML = `<th class="sticky-left">Component</th>`;
    model.perArea.forEach(a => {
      const th = document.createElement("th"); th.textContent = a.name||a.type; head.appendChild(th);
    });
    head.appendChild(Object.assign(document.createElement("th"), {textContent:"Total"}));
    const body = $("#actBody"); body.innerHTML="";
    model.rows.forEach(r => {
      const tr = document.createElement("tr");
      const name = document.createElement("td"); name.className="sticky-left"; name.textContent = r.name;
      tr.appendChild(name);
      r.arr.forEach(v => {
        const td = document.createElement("td"); td.className="num"; td.textContent = fmt(v); tr.appendChild(td);
      });
      const sumTd = document.createElement("td"); sumTd.className="num"; sumTd.textContent = fmt(r.sum); tr.appendChild(sumTd);
      body.appendChild(tr);
    });
    const foot = $("#actFootRow"); foot.innerHTML = `<td class="sticky-left right"><strong>Total</strong></td>`;
    // totals per area
    model.perArea.forEach((a,i)=>{
      const colSum = model.rows.reduce((s,row)=> s + row.arr[i],0);
      const td = document.createElement("td"); td.className="num"; td.textContent = fmt(colSum);
      foot.appendChild(td);
    });
    const grand = model.rows.reduce((s,row)=> s + row.sum,0);
    foot.appendChild(Object.assign(document.createElement("td"), {className:"num", textContent: fmt(grand)}));

    // Purchase Summary
    const pt = $("#purchaseTable tbody"); pt.innerHTML="";
    model.purchaseRows.forEach(r=>{
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${r.category}</td>
        <td>${r.item}</td>
        <td class="num">${fmt(r.qty)}</td>
        <td class="num">${r.unit||""}</td>
        <td class="num">${fmt(r.unitPrice)}</td>
        <td class="num">${fmt(r.total)}</td>
      `;
      pt.appendChild(tr);
    });
    $("#purchaseTotal").textContent = fmt(model.purchaseTotal);
  }

  // ---------- Export ----------
  async function exportAsPdf(){
    const root = $("#sheetRoot");
    // Temporarily stretch to a fixed width for a predictable scale
    const prevWidth = root.style.width;
    root.style.width = "1200px";
    await new Promise(r => setTimeout(r, 50));
    const canvas = await html2canvas(root, { scale: 2, backgroundColor: "#0b1220" });
    const imgData = canvas.toDataURL("image/jpeg", 0.72); // reduce size
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4", compress: true });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const ratio = Math.min(pageW / canvas.width, pageH / canvas.height);
    const w = canvas.width * ratio, h = canvas.height * ratio;
    pdf.addImage(imgData, "JPEG", (pageW-w)/20, (pageH-h)/20, w*0.9, h*0.9, "", "SLOW");
    pdf.save("mgc-pricing.pdf");
    root.style.width = prevWidth;
  }
  async function exportAsPng(){
    const root = $("#sheetRoot");
    const prevWidth = root.style.width;
    root.style.width = "1200px";
    await new Promise(r => setTimeout(r, 50));
    const canvas = await html2canvas(root, { scale: 2, backgroundColor: "#0b1220" });
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url; a.download = "mgc-pricing.png"; a.click();
    root.style.width = prevWidth;
  }

  // ---------- Events: Project CRUD ----------
  function bindTopbar(){
    $("#projectSelect").onchange = e => {
      state.currentId = e.target.value;
      saveState(); renderAll();
    };
    $("#addProjectBtn").onclick = ()=>{
      const name = prompt("New project name?","Untitled");
      if (name){
        const p = createNewProject(name);
        state.projects.push(p); state.currentId = p.id; saveState(); renderProjectsUI(); renderAll();
      }
    };
    $("#cloneProjectBtn").onclick = ()=>{
      const cur = currentProject(); if (!cur) return;
      const p = cloneProject(cur);
      state.projects.push(p); state.currentId = p.id; saveState(); renderProjectsUI(); renderAll();
    };
    $("#deleteProjectBtn").onclick = ()=>{
      if (!confirm("Delete this project? This cannot be undone.")) return;
      state.projects = state.projects.filter(p => p.id !== state.currentId);
      if (!state.projects.length){
        const p = createNewProject("Project 1"); state.projects=[p]; state.currentId=p.id;
      } else {
        state.currentId = state.projects[0].id;
      }
      saveState(); renderProjectsUI(); renderAll();
    };
    $("#exportPdfBtn").onclick = exportAsPdf;
    $("#exportPngBtn").onclick = exportAsPng;
  }

  // ---------- Add Area ----------
  function bindAreaAdd(){
    $("#addAreaBtn").onclick = ()=>{
      const proj = currentProject();
      const name = $("#newAreaName").value.trim() || `Area ${proj.data.areas.length+1}`;
      const type = $("#newAreaType").value;
      const sqft = toNum($("#newAreaSqft").value);
      const extra = toNum($("#newAreaExtra").value);
      const id = "a_"+Math.random().toString(36).slice(2,9);
      proj.data.areas.push({id,name,type,sqft,extraCost:extra});
      $("#newAreaName").value = ""; $("#newAreaSqft").value=""; $("#newAreaExtra").value="";
      autosave(); renderAll();
    };
  }

  // ---------- Init ----------
  function boot(){
    loadState();
    renderProjectsUI();
    bindTopbar();
    bindAreaAdd();
    renderAll();
  }
  document.addEventListener("DOMContentLoaded", boot);
})();

/* Mejoras del testeo con AMSA (Colomba y Rodrigo, noviembre 2026).
   Pendientes explícitos, plan de trabajo editable, cierre con motivo,
   confirmaciones, calendario descargable y texto de ayuda para la IA. */

/* ---------- Ventana de confirmación (en la página, no del navegador) ---------- */
let dlgPrevio = null;
function dlgSiva({ titulo, cuerpo, ok = "Aceptar", cancelar = "Cancelar", onOk, validar }) {
  cerrarDlgSiva(true);
  dlgPrevio = document.activeElement;
  const bg = document.createElement("div");
  bg.className = "dlg-bg"; bg.id = "dlgSiva";
  bg.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgTit"><h2 id="dlgTit">${esc(titulo)}</h2><div class="dlg-b">${cuerpo}</div><p class="dlg-err" id="dlgErr" role="alert" hidden></p><div class="dlg-a"><button type="button" class="btn-outline" id="dlgNo">${esc(cancelar)}</button><button type="button" class="btn-accent" id="dlgOk">${esc(ok)}</button></div></div>`;
  document.body.appendChild(bg);
  const f = bg.querySelector("input,textarea,button#dlgOk"); if (f) f.focus();
  bg.onclick = e => { if (e.target === bg) cerrarDlgSiva(); };
  bg.onkeydown = e => { if (e.key === "Escape") cerrarDlgSiva(); };
  bg.querySelector("#dlgNo").onclick = () => cerrarDlgSiva();
  bg.querySelector("#dlgOk").onclick = () => {
    if (validar) { const m = validar(bg); if (m) { const er = bg.querySelector("#dlgErr"); er.textContent = m; er.hidden = false; return; } }
    const fn = onOk; cerrarDlgSiva(true); if (fn) fn(bg);
  };
}
function cerrarDlgSiva(sinFoco) {
  const d = document.getElementById("dlgSiva"); if (d) d.remove();
  if (!sinFoco && dlgPrevio && dlgPrevio.focus && document.contains(dlgPrevio)) dlgPrevio.focus();
}

/* ---------- Qué está pendiente y qué sigue ---------- */
function pendientesDe(v) {
  const r = [], c = completitud(v);
  if (v.etapa === 3 && !v.calif) r.push({ t: "Falta calificar el vínculo (en la ficha, sección Evaluación).", a: "Calificar ahora", f: "cal" });
  if (c.pct < 50) r.push({ t: "Faltan datos de la ficha: " + c.faltan.join(", ") + ".", a: "Completar datos", f: "edit" });
  return r;
}
function pendientesBannerHTML(v, ed) {
  const p = pendientesDe(v); if (!p.length) return "";
  return `<div class="pend-box" role="status"><b>Pendiente en este vínculo</b><ul>${p.map(x => `<li><span>${esc(x.t)}</span>${ed ? `<button type="button" class="link-btn" data-pend="${x.f}">${x.a} →</button>` : ""}</li>`).join("")}</ul></div>`;
}
function pendientesListaHTML(lista) {
  const c = lista.filter(v => pendientesDe(v).length); if (!c.length) return "";
  return `<ul class="pend-list">${c.map(v => `<li><a class="lnk" href="#/ficha/${v.id}">${esc(v.nombre)}</a>: ${pendientesDe(v).map(x => esc(x.t.replace(/\.$/, "").replace(" (en la ficha, sección Evaluación)", ""))).join(" · ")}</li>`).join("")}</ul>`;
}
function siguientePaso(v) {
  const pend = v.hitos.find(h => !h.ok && !h.no), s = saludDe(v), c = contraparte(v.contraparte);
  if (v.etapa === 3) return v.calif ? "Vínculo terminado y calificado." : "Calificar el vínculo.";
  if (s.k === "rojo" || s.k === "amarillo") return `Llamar o confirmar con ${v.contacto.nombre || c.corto} que el vínculo sigue en pie${pend ? ", antes de «" + pend.t + "»" : ""}.`;
  return pend ? `Hacer «${pend.t}».` : "Todas las tareas están hechas: revisa si corresponde terminar el vínculo.";
}

/* ---------- Plan de trabajo: ahora / sigue y edición ---------- */
let planEd = null;
function planCardHTML(v, ed) {
  const hechos = v.hitos.filter(h => h.ok).length, pr = progreso(v);
  const act = v.hitos.findIndex(h => !h.ok && !h.no), sig = act < 0 ? -1 : v.hitos.findIndex((h, i) => i > act && !h.ok && !h.no);
  const editando = ed && planEd === v.id;
  const filas = v.hitos.map((h, i) => editando
    ? `<div class="plan-ed"><input class="input" value="${esc(h.t)}" data-hito-t="${i}" aria-label="Tarea ${i + 1}"><button type="button" class="ic-btn" data-hito-sube="${i}" ${i ? "" : "disabled"} aria-label="Subir tarea">↑</button><button type="button" class="ic-btn" data-hito-baja="${i}" ${i < v.hitos.length - 1 ? "" : "disabled"} aria-label="Bajar tarea">↓</button><button type="button" class="ic-btn quita" data-hito-quita="${i}" aria-label="Quitar tarea">×</button></div>`
    : `<label class="hito ${h.ok ? "ok" : ""} ${h.no ? "no" : ""} ${i === act ? "ahora" : ""}"><input type="checkbox" data-hito="${i}" ${h.ok ? "checked" : ""} ${ed && !h.no ? "" : "disabled"}><span>${esc(h.t)}</span>${i === act ? `<em class="tg ahora">Ahora</em>` : i === sig ? `<em class="tg sigue">Sigue</em>` : ""}${h.no ? `<em class="tg no">No realizada</em>` : ""}</label>`).join("");
  const pos = v.hitos.length && v.etapa < 3 ? (act >= 0 ? `Vas en la tarea ${act + 1} de ${v.hitos.length}: «${esc(v.hitos[act].t)}».${sig >= 0 ? ` Después sigue «${esc(v.hitos[sig].t)}».` : " Es la última."}` : "Hiciste todas las tareas del plan.") : "";
  return `<div class="card plan"><div class="head-row"><p class="card-title" style="margin:0">Plan de trabajo</p><span class="pcell">${barra(pr)}<b>${hechos} de ${v.hitos.length}</b></span></div>
    ${pos ? `<p class="plan-pos">${pos}</p>` : ""}
    ${v.etapa < 3 ? `<p class="plan-sig"><b>Siguiente paso:</b> ${esc(siguientePaso(v))}</p>` : ""}
    <p class="help" style="margin:4px 0 6px">${editando ? "Cambia el texto, el orden o quita tareas. Los cambios quedan en el historial." : "Marca las tareas a medida que se cumplen: el avance se calcula solo."}</p>
    ${filas || `<p class="muted small">Sin tareas.</p>`}
    ${ed ? `<div class="inline-form"><input class="input" id="nuevoHito" placeholder="Agregar una tarea" aria-label="Nueva tarea"><button class="btn-outline" id="addHito">Agregar</button></div>
    <p class="plan-ed-acts"><button type="button" class="link-btn" id="planEditar">${editando ? "Listo, terminé de editar" : "Editar el plan (cambiar, ordenar o quitar tareas)"}</button></p>` : ""}</div>`;
}
function wirePlanEditable(v) {
  const pe = $("#planEditar"); if (!pe) return;
  pe.onclick = () => { planEd = planEd === v.id ? null : v.id; render(); };
  const cambio = txt => { nuevaVersion(v, ME.nombre, txt); guardar(); render(); };
  $$("[data-hito-t]").forEach(i => i.onchange = () => {
    const k = +i.dataset.hitoT, t = i.value.trim(), antes = v.hitos[k].t;
    if (!t) { i.value = antes; return; }
    if (t !== antes) { v.hitos[k].t = t; cambio(`Plan de trabajo: tarea «${antes}» cambiada a «${t}».`); }
  });
  $$("[data-hito-sube]").forEach(b => b.onclick = () => { const k = +b.dataset.hitoSube; [v.hitos[k - 1], v.hitos[k]] = [v.hitos[k], v.hitos[k - 1]]; cambio(`Plan de trabajo: «${v.hitos[k - 1].t}» subió de posición.`); });
  $$("[data-hito-baja]").forEach(b => b.onclick = () => { const k = +b.dataset.hitoBaja; [v.hitos[k + 1], v.hitos[k]] = [v.hitos[k], v.hitos[k + 1]]; cambio(`Plan de trabajo: «${v.hitos[k + 1].t}» bajó de posición.`); });
  $$("[data-hito-quita]").forEach(b => b.onclick = () => {
    const k = +b.dataset.hitoQuita, h = v.hitos[k];
    v.hitos.splice(k, 1); nuevaVersion(v, ME.nombre, `Plan de trabajo: se quitó «${h.t}».`); guardar(); render();
    toast(`Quitaste «${h.t}» del plan`, () => { v.hitos.splice(k, 0, h); v.versiones.pop(); guardar(); render(); });
  });
}

/* ---------- Terminar un vínculo con motivo ---------- */
const MOTIVOS_CIERRE = [
  { id: "cumplido", t: "Se cumplió el plan" },
  { id: "sin-respuesta", t: "La institución no respondió" },
  { id: "no-resulto", t: "No resultó" },
  { id: "otro", t: "Otro motivo" }
];
function cerrarVinculoDlg(v, despues) {
  const pend = v.hitos.filter(h => !h.ok);
  const sug = pend.length ? (saludDe(v).k === "rojo" ? "sin-respuesta" : "no-resulto") : "cumplido";
  dlgSiva({
    titulo: `Terminar «${v.nombre}»`,
    cuerpo: `<p>Elige por qué termina este vínculo. Queda en el historial y se puede reabrir después.</p>
      <fieldset class="dlg-opts"><legend class="sr">Motivo</legend>${MOTIVOS_CIERRE.map(m => `<label class="dlg-op"><input type="radio" name="motivoC" value="${m.id}" ${m.id === sug ? "checked" : ""}> ${m.t}</label>`).join("")}</fieldset>
      <label class="f" for="motivoN">Nota <small>(opcional; obligatoria si es «Otro motivo»)</small></label><textarea class="input" id="motivoN" rows="2" placeholder="Ej.: El contacto cambió de cargo y no hubo respuesta"></textarea>
      ${pend.length ? `<p class="help">Las ${pend.length} ${pend.length === 1 ? "tarea pendiente quedará" : "tareas pendientes quedarán"} como «No realizadas».</p>` : ""}`,
    ok: "Terminar vínculo",
    validar: bg => { const m = bg.querySelector("input[name=motivoC]:checked"); return m && m.value === "otro" && !bg.querySelector("#motivoN").value.trim() ? "Cuéntanos brevemente el motivo." : ""; },
    onOk: bg => {
      const m = bg.querySelector("input[name=motivoC]:checked").value, nota = bg.querySelector("#motivoN").value.trim(), antes = v.etapa;
      const hitosAntes = JSON.stringify(v.hitos), cierreAntes = v.cierre;
      v.hitos.forEach(h => { if (!h.ok) h.no = true; });
      v.cierre = { motivo: m, nota, fecha: hoy(), por: ME.nombre };
      v.etapa = 3;
      nuevaVersion(v, ME.nombre, `Vínculo terminado: ${MOTIVOS_CIERRE.find(x => x.id === m).t.toLowerCase()}${nota ? " (" + nota + ")" : ""}.`);
      guardar(); render();
      toast("Vínculo terminado", () => { v.etapa = antes; v.hitos = JSON.parse(hitosAntes); if (cierreAntes) v.cierre = cierreAntes; else delete v.cierre; v.versiones.pop(); guardar(); render(); });
      if (despues) despues();
    }
  });
}
function reabrirLimpiar(v) { delete v.cierre; v.hitos.forEach(h => { delete h.no; }); }
function cierreTxtHTML(v) {
  if (!v.cierre) return "";
  const m = MOTIVOS_CIERRE.find(x => x.id === v.cierre.motivo);
  return `<div class="banner cierre-box">Terminado el ${fechaTxt(v.cierre.fecha)}: <b>${esc(m ? m.t.toLowerCase() : "")}</b>${v.cierre.nota ? ". " + esc(v.cierre.nota) : ""}</div>`;
}

/* ---------- Seguimiento: qué hacer cuando no hay respuesta ---------- */
function guiaSeguimientoHTML(v, ed) {
  if (v.etapa === 3 || v.cuestionarios.some(q => q.estado === "respondido")) return "";
  return `<div class="note guia-seg"><b>¿Qué hago aquí?</b>Si la institución aún no responde: (1) llámala o escríbele y deja una ${ed ? `<button type="button" class="link-btn" id="notaGuia">nota</button>` : "nota"} de lo conversado; (2) prueba con otro contacto de la institución; (3) si ya no corresponde seguir, termina el vínculo indicando el motivo.</div>`;
}

/* ---------- Calendario: llevarlo fuera de SIVA ---------- */
function icsEscape(t) { return String(t || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
function calendarioICS(eventos) {
  const sello = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const dia = f => f.replace(/-/g, "");
  const sig = f => { const d = new Date(f + "T12:00:00"); d.setDate(d.getDate() + 1); return fechaLocal(d).replace(/-/g, ""); };
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SIVA//Calendario//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:SIVA"];
  eventos.forEach((e, i) => {
    L.push("BEGIN:VEVENT", `UID:siva-${i}-${dia(e.f)}@siva.local`, `DTSTAMP:${sello}`, `DTSTART;VALUE=DATE:${dia(e.f)}`, `DTEND;VALUE=DATE:${sig(e.f)}`,
      `SUMMARY:${icsEscape(e.txt)}`, `DESCRIPTION:${icsEscape(CAL_TIPOS[e.t].n + (e.sub ? " · " + e.sub : ""))}`, "END:VEVENT");
  });
  L.push("END:VCALENDAR");
  return L.join("\r\n");
}
function descargarCalendario(eventos) {
  if (!eventos.length) { toast("No hay eventos para descargar con los tipos elegidos."); return; }
  const blob = new Blob([calendarioICS(eventos)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "calendario-siva.ics";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast(`Se descargó el calendario con ${eventos.length} ${eventos.length === 1 ? "evento" : "eventos"}. Ábrelo para agregarlo a Google Calendar u Outlook.`);
}

/* ---------- Qué es la IA en SIVA ---------- */
const AI_QUE_ES = `<div class="ai-que"><b>¿Qué hace la IA en SIVA?</b>Te ahorra escribir: ordena notas o dictado de una reunión y propone cambios en la ficha (estado, fechas, contactos). Tú revisas y apruebas cada cambio antes de guardarlo; nada se modifica solo.</div>`;

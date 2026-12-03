(function () {
  "use strict";
  const sections = window.defensa;
  const nav = document.getElementById("secciones");
  const slides = document.getElementById("slides");
  const menu = document.getElementById("menu");
  const sidebar = document.getElementById("sidebar");
  const veil = document.getElementById("veil");
  const layout = document.getElementById("layout");
  const narrow = matchMedia("(max-width: 920px)");
  const before = document.getElementById("anterior");
  const after = document.getElementById("siguiente");
  const status = document.getElementById("toast");
  const storageKey = "bigdata-defensa-checklist-v1";
  let completed = new Set();
  let index = 0;
  let toastTime;

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(saved)) completed = new Set(saved);
  } catch {}

  nav.innerHTML = sections.map((part, i) =>
    `<a href="#${part.id}" class="nav-link"><span class="nav-no" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>${part.nav}</a>`
  ).join("");
  slides.innerHTML = sections.map((part, i) =>
    `<article id="sec-${part.id}" class="page" aria-labelledby="title-${part.id}" hidden>
     ${i === 0 ? part.html.replace("<h1 ", `<h1 id="title-${part.id}" `) : `
       <header class="page-heading">
         <p class="eyebrow">${part.nav}</p>
         <h2 id="title-${part.id}" tabindex="-1">${part.title}</h2>
         <p class="lead">${part.lead}</p>
       </header>${part.html}`}
     </article>`
  ).join("");

  const allChecks = [...document.querySelectorAll("input[data-check]")];
  const validKeys = new Set(allChecks.map(box => box.dataset.check));
  completed = new Set([...completed].filter(key => validKeys.has(key)));

  function synchronizeChecks() {
    for (const box of allChecks) {
      box.checked = completed.has(box.dataset.check);
      box.closest("tr")?.classList.toggle("is-done", box.checked);
    }
    const n = [...completed].filter(key => key.startsWith("ENT-")).length;
    const count = `${n} de 13 entregables`;
    document.getElementById("progress-label").textContent = count;
    const progress = document.getElementById("progress");
    progress.value = n;
    progress.textContent = count;
    const tech = document.querySelector("#sec-requisitos .disclosure > summary");
    const m = [...completed].filter(key => key.startsWith("REQ-")).length;
    tech.textContent = `Matriz de requisitos técnicos (${m}/12)`;
  }

  function toggleMenu(open) {
    sidebar.hidden = !open;
    veil.hidden = !open || !narrow.matches;
    layout.classList.toggle("menu-closed", !open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Cerrar menú de secciones" : "Abrir menú de secciones");
  }
  function route({ focus = false } = {}) {
    const key = location.hash.slice(1);
    const match = sections.findIndex(part => part.id === key);
    index = match >= 0 ? match : 0;
    const selection = sections[index];
    for (const part of sections) {
      document.getElementById(`sec-${part.id}`).hidden = part !== selection;
    }
    for (const link of nav.querySelectorAll("a")) {
      if (link.getAttribute("href") === `#${selection.id}`) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }

    const pager = (link, adjacent) => {
      link.setAttribute("href", adjacent ? `#${adjacent.id}` : "#inicio");
      link.setAttribute("aria-disabled", String(!adjacent));
      link.tabIndex = adjacent ? 0 : -1;
    };
    pager(before, sections[index - 1]);
    pager(after, sections[index + 1]);
    document.getElementById("folio").textContent = `${index + 1} / ${sections.length}`;
    document.title = `${selection.title} · Defensa de Big Data`;

    if (narrow.matches) toggleMenu(false);
    if (focus) {
      const heading = document.getElementById(`title-${selection.id}`);
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function announce(text) {
    clearTimeout(toastTime);
    status.textContent = text;
    status.hidden = false;
    toastTime = setTimeout(() => { status.hidden = true; }, 3200);
  }

  async function copy(button) {
    const code = button.closest(".terminal").querySelector("code");
    const value = code.textContent;
    let ok = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch {}
    }
    if (!ok) {
      const temporary = document.createElement("textarea");
      temporary.value = value;
      temporary.setAttribute("readonly", "");
      Object.assign(temporary.style, { position: "fixed", left: "-10000px", top: "0" });
      document.body.append(temporary);
      temporary.select();
      try {
        ok = document.execCommand("copy");
      } catch {}
      temporary.remove();
      button.focus({ preventScroll: true });
    }
    if (!ok) {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      announce("Texto seleccionado. Copiar con Ctrl+C.");
      return;
    }
    button.textContent = "Copiado";
    announce("Copiado al portapapeles");
    setTimeout(() => { button.textContent = "Copiar"; }, 1400);
  }

  document.addEventListener("change", event => {
    const box = event.target.closest("input[data-check]");
    if (!box) return;
    if (box.checked) completed.add(box.dataset.check);
    else completed.delete(box.dataset.check);
    synchronizeChecks();
    try {
      localStorage.setItem(storageKey, JSON.stringify([...completed]));
    } catch {
      announce("El navegador conserva el avance durante esta sesión.");
    }
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-copy]");
    if (button) copy(button);
  });
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    document.getElementById("contenido").focus();
  });
  menu.addEventListener("click", () => {
    toggleMenu(sidebar.hidden);
    if (!sidebar.hidden && narrow.matches) nav.querySelector("a[aria-current]")?.focus();
  });
  veil.addEventListener("click", () => {
    toggleMenu(false);
    menu.focus();
  });
  nav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (link?.getAttribute("href") === location.hash && narrow.matches) {
      toggleMenu(false);
      document.getElementById("contenido").focus({ preventScroll: true });
    }
  });
  window.addEventListener("hashchange", () => route({ focus: true }));
  narrow.addEventListener("change", event => toggleMenu(!event.matches));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && narrow.matches && !sidebar.hidden) {
      toggleMenu(false);
      menu.focus();
      return;
    }
    if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey ||
        event.target.closest("a, button, input, textarea, select, summary, pre") ||
        window.getSelection()?.toString()) return;
    const adjacent = event.key === "ArrowLeft" ? sections[index - 1] :
      event.key === "ArrowRight" ? sections[index + 1] : null;
    if (adjacent) {
      event.preventDefault();
      location.hash = adjacent.id;
    }
  });

  toggleMenu(!narrow.matches);
  synchronizeChecks();
  route();
})();

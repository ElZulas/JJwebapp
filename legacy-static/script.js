const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function setActiveNav() {
  const links = $$(".nav__link");
  const sections = links
    .map((a) => {
      const id = a.getAttribute("href")?.replace("#", "");
      if (!id) return null;
      const el = document.getElementById(id);
      if (!el) return null;
      return { a, el };
    })
    .filter(Boolean);

  if (sections.length === 0) return;

  const y = window.scrollY + 140;
  let active = sections[0].a;
  for (const s of sections) {
    if (s.el.offsetTop <= y) active = s.a;
  }

  for (const a of links) a.classList.toggle("is-active", a === active);
}

function smoothScroll() {
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='#']");
    if (!a) return;
    const href = a.getAttribute("href");
    if (!href || href === "#") return;
    const id = href.slice(1);
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function carousel() {
  const quotes = [
    "“¡Vaya! Esta es la forma correcta de hacer negocios! Estos chicos hacen mucho más fácil la vida de la gente!”",
    "“Excelente atención y solución rápida. Volvería a contratar su servicio sin pensarlo.”",
  ];

  const quoteEl = $("#quote");
  const dots = $$(".dot");
  if (!quoteEl || dots.length === 0) return;

  let idx = 0;
  const apply = () => {
    quoteEl.textContent = quotes[idx];
    dots.forEach((d, i) => d.classList.toggle("is-active", i === idx));
  };

  dots.forEach((d, i) =>
    d.addEventListener("click", () => {
      idx = i;
      apply();
    }),
  );

  setInterval(() => {
    idx = (idx + 1) % quotes.length;
    apply();
  }, 6000);
}

function contactForm() {
  const form = $("#contact-form");
  const note = $("#form-note");
  if (!form || !note) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    note.textContent = "Gracias. Tu mensaje fue capturado (demo).";
    form.reset();
    setTimeout(() => {
      note.textContent = "";
    }, 5000);
  });
}

window.addEventListener("scroll", () => setActiveNav(), { passive: true });
window.addEventListener("load", () => {
  smoothScroll();
  carousel();
  contactForm();
  setActiveNav();
});


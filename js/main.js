const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const part = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Menu */
const nav = document.getElementById("nav");
const burger = nav.querySelector(".burger");
const menu = document.getElementById("menu");
const setMenu = (open) => { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); menu.inert = !open; };
setMenu(false);
burger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
menu.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); burger.focus(); } });
document.addEventListener("click", (e) => !nav.contains(e.target) && setMenu(false));

/* Big headings: words rise into place */
$$(".sp, .words").forEach((el) => {
  const words = el.textContent.trim().split(/\s+/);
  const quote = el.matches(".words");
  if (!quote) el.setAttribute("aria-label", words.join(" "));
  el.innerHTML = words.map((w, i) => `<span class="w"${quote ? "" : ' aria-hidden="true"'}><span style="--i:${i}">${w}</span></span>`).join(" ");
});
const seen = new IntersectionObserver((items) => items.forEach((i) => {
  if (!i.isIntersecting) return;
  i.target.classList.add("seen");
  seen.unobserve(i.target);
}), { rootMargin: "0px 0px -8% 0px" });
$$(".ap, .sp").forEach((el) => seen.observe(el));

/* Everything that follows the scroll position */
const themed = $$("[data-theme]");
const hero = document.querySelector(".hero"), stage = hero && hero.querySelector(".stage");
const reelBox = document.getElementById("reel");
const cards = $$(".sc"), wins = $$(".win");
const wide = matchMedia("(min-width: 900px)");
let offTimer;

/* The frame around "brands" opens again every time the hero comes back */
const pick = document.querySelector(".pick");
let boxShut = false;
const boxMoves = () => pick.getAnimations({ subtree: true }).filter((a) => ["off", "on", "sweep", "show"].includes(a.animationName));
const shutBox = () => { boxShut = true; boxMoves().forEach((a) => { a.pause(); a.currentTime = 0; }); };
const openBox = () => { boxShut = false; boxMoves().forEach((a) => { a.currentTime = 950; a.play(); }); };
if (pick && !calm) addEventListener("pageshow", (e) => { if (e.persisted && scrollY < innerHeight / 2) { shutBox(); openBox(); } });

const onScroll = () => {
  const vh = innerHeight, y = scrollY;
  let theme = root.classList.contains("light") ? "light" : "dark";
  for (const s of themed) { const r = s.getBoundingClientRect(); if (r.top <= vh * .55 && r.bottom > vh * .55) { theme = s.dataset.theme; break; } }
  if (!root.classList.contains(theme)) { root.classList.remove("light", "dark"); root.classList.add(theme); }
  clearTimeout(offTimer);
  if (theme === "dark") field.on = true; else offTimer = setTimeout(() => { field.on = false; }, 900);

  if (hero && !calm) {
    const p = clamp(y / (hero.offsetHeight - vh));
    const inHero = y < hero.offsetHeight;
    const out = part(p, .04, .34);
    stage.style.opacity = 1 - out;
    stage.style.transform = `translateY(${-out * 12}vh) scale(${1 - out * .08})`;
    stage.style.visibility = out > .99 ? "hidden" : "";
    if (out > .99 && !boxShut) shutBox(); else if (out < .5 && boxShut) openBox();
    field.morph = inHero ? part(p, .14, .62) : 0;
    field.zoom = inHero ? Math.pow(part(p, .72, 1.12), 1.4) : 0;
    field.dim = inHero ? 1 : .42;
  } else field.dim = hero ? 1 : .5;

  if (calm) return;
  if (reelBox) { const r = reelBox.parentElement.getBoundingClientRect(); reelBox.style.setProperty("--s", .8 + .2 * part((vh - r.top) / vh, .1, .95)); }
  if (wide.matches) cards.forEach((c, i) => {
    const n = cards[i + 1];
    if (!n) return;
    const k = clamp(1 - (n.getBoundingClientRect().top - c.getBoundingClientRect().top) / c.offsetHeight);
    c.firstElementChild.style.transform = `scale(${1 - k * .06})`;
    c.firstElementChild.style.filter = k > .02 ? `brightness(${1 - k * .12})` : "";
  });
  wins.forEach((w) => {
    const r = w.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const im = w.firstElementChild, t = clamp((vh - r.top) / (vh + r.height));
    im.style.transform = `translateY(${-(im.offsetHeight - r.height) * t * .75}px)`;
  });
};
let queued = false;
const wake = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } };
addEventListener("scroll", wake, { passive: true });
addEventListener("resize", wake);
addEventListener("load", wake);
onScroll();

/* Hero icon: one vector shape that keeps turning into the next */
const morph = document.getElementById("morph");
if (morph) {
  const path = morph.querySelector("path"), g = morph.querySelector("g"), n = 96;
  const shapes = [
    () => 11,
    (a) => 10.6 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 7) + Math.pow(Math.abs(Math.sin(a)), 7), 1 / 7),
    (a) => 9 + 3.4 * Math.cos(4 * a),
    (a) => 12.6 / Math.pow(Math.pow(Math.abs(Math.cos(a)), .8) + Math.pow(Math.abs(Math.sin(a)), .8), 1 / .8),
    (a) => 9.6 + 2.4 * Math.cos(8 * a),
  ];
  const show = (t) => {
    const i = Math.floor(t) % shapes.length, k = part(t % 1, .5, 1), A = shapes[i], B = shapes[(i + 1) % shapes.length];
    const at = (j) => { const a = j / n * Math.PI * 2, r = A(a) * (1 - k) + B(a) * k; return [r * Math.cos(a), r * Math.sin(a)]; };
    path.setAttribute("d", "M" + Array.from({ length: n }, (_, j) => at(j).map((v) => v.toFixed(2)).join(" ")).join("L") + "Z");
    g.innerHTML = [0, 1, 2, 3].map((q) => { const [x, y] = at(q * n / 4); return `<rect x="${(x - 1.5).toFixed(2)}" y="${(y - 1.5).toFixed(2)}" width="3" height="3"/>`; }).join("");
  };
  show(2);
  if (!calm) { const run = (now) => { if (scrollY < innerHeight) show(now / 1500 + 2); requestAnimationFrame(run); }; requestAnimationFrame(run); }
}

/* Numbers count up each time they come into view */
if (!calm) {
  const nums = $$(".nums dd");
  const count = new IntersectionObserver((items) => items.forEach(({ target: el, isIntersecting }) => {
    const end = parseInt(el.dataset.n, 10), k = nums.indexOf(el);
    cancelAnimationFrame(el.raf);
    if (!isIntersecting) { el.firstElementChild.textContent = "0+"; return; }
    const start = performance.now() + k * 150, long = 1900;
    const step = (now) => {
      const t = clamp((now - start) / long);
      el.firstElementChild.textContent = Math.round(end * (1 - Math.pow(1 - t, 3))) + "+";
      if (t < 1) el.raf = requestAnimationFrame(step);
    };
    el.raf = requestAnimationFrame(step);
  }), { rootMargin: "0px 0px -12% 0px" });
  nums.forEach((el) => count.observe(el));
}

/* Showreel */
if (reelBox) {
  const scenes = $$(".scene", reelBox), segs = $$(".segs button", reelBox), cap = reelBox.querySelector(".cap"), play = reelBox.querySelector(".play");
  const long = 5200;
  let i = 0, t = 0, last = 0, playing = !calm, visible = false;
  const go = (n) => {
    if (n === i) return;
    scenes.forEach((s) => s.classList.remove("was"));
    scenes[i].classList.replace("on", "was");
    segs[i].style.setProperty("--p", 0);
    i = n; t = 0;
    scenes[i].classList.add("on");
    if (!calm) scenes[i].animate({ clipPath: ["inset(100% 0 0 0)", "inset(0 0 0 0)"] }, { duration: 1000, easing: "cubic-bezier(.76,0,.18,1)" });
    cap.classList.add("swap");
    setTimeout(() => { cap.firstElementChild.textContent = scenes[i].dataset.name; cap.lastElementChild.textContent = scenes[i].dataset.kind; cap.classList.remove("swap"); }, 350);
  };
  const setPlay = (on) => { playing = on; reelBox.classList.toggle("paused", !on); play.setAttribute("aria-label", on ? "Pause showreel" : "Play showreel"); };
  setPlay(playing);
  play.addEventListener("click", () => setPlay(!playing));
  segs.forEach((s, n) => s.addEventListener("click", () => go(n)));
  const run = (now) => {
    const dt = Math.min(400, now - last); last = now;
    if (playing) { t += dt; if (t >= long) go((i + 1) % scenes.length); }
    segs[i].style.setProperty("--p", playing || t ? t / long : 1);
    if (visible) requestAnimationFrame(run);
  };
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    reelBox.classList.toggle("away", !visible);
    if (visible && !was) { last = performance.now(); requestAnimationFrame(run); }
  }).observe(reelBox);
}

/* Testimonials: slide on by themselves, stop while you point at them or pick one */
const quotes = $$(".q"), tabs = $$(".dots button");
if (tabs.length) {
  const box = document.querySelector(".fb"), long = 4500;
  let i = 0, t = 0, last = 0, held = false, auto = !calm, visible = false;
  const pick = (n) => {
    tabs[i].style.setProperty("--p", 0); i = n; t = 0;
    tabs.forEach((b, k) => {
      b.setAttribute("aria-current", k === i);
      quotes[k].classList.toggle("on", k === i);
      quotes[k].style.setProperty("--o", (k - i + tabs.length) % tabs.length === tabs.length - 1 ? -1 : 1);
    });
    if (!auto) tabs[i].style.setProperty("--p", 1);
  };
  pick(0);
  tabs.forEach((b, n) => b.addEventListener("click", () => { auto = false; pick(n); }));
  box.addEventListener("pointerenter", (e) => { held = e.pointerType === "mouse"; });
  box.addEventListener("pointerleave", () => { held = false; });
  const run = (now) => {
    const dt = Math.min(400, now - last); last = now;
    if (auto && !held) { t += dt; if (t >= long) pick((i + 1) % tabs.length); }
    if (auto) tabs[i].style.setProperty("--p", t / long);
    if (visible && auto) requestAnimationFrame(run);
  };
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was) { last = performance.now(); requestAnimationFrame(run); }
  }, { threshold: .3 }).observe(box);
}

/* FAQ: one open at a time, with a smooth height change */
const slide = (d, open) => {
  const a = d.querySelector(".ans");
  a.getAnimations().forEach((m) => m.cancel());
  if (open) d.open = true;
  d.classList.toggle("closing", !open);
  const h = a.scrollHeight;
  const m = a.animate({ height: open ? ["0px", h + "px"] : [h + "px", "0px"], opacity: open ? [0, 1] : [1, 0] },
    { duration: calm ? 0 : 350, easing: "cubic-bezier(.2,.8,.2,1)" });
  m.onfinish = () => { if (!open) { d.open = false; d.classList.remove("closing"); } };
};
const faqs = $$(".faqs details");
faqs.forEach((d) => d.querySelector("summary").addEventListener("click", (e) => {
  e.preventDefault();
  const opening = !d.open || d.classList.contains("closing");
  faqs.forEach((o) => o !== d && o.open && !o.classList.contains("closing") && slide(o, false));
  slide(d, opening);
}));

/* Contact form: sent through FormSubmit to the address in the form's action */
const form = document.querySelector(".form");
if (form) form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = form.querySelector("button"), note = form.querySelector(".note-f"), sent = document.getElementById("sent");
  note.textContent = "";
  button.disabled = true;
  button.textContent = "Sending...";
  try {
    const r = await fetch(form.action.replace("formsubmit.co/", "formsubmit.co/ajax/"), {
      method: "POST", headers: { Accept: "application/json" }, body: new FormData(form),
    });
    const out = await r.json();
    if (!r.ok || String(out.success) !== "true") throw new Error(out.message);
    const name = form.elements.name.value.trim().split(/\s+/)[0];
    sent.querySelector("h2").textContent = name ? `Thank you, ${name}!` : "Thank you!";
    form.reset();
    sent.showModal();
  } catch {
    const mail = form.action.split("/").pop();
    note.innerHTML = `Your message wasn't sent. Please email <a href="mailto:${mail}">${mail}</a> instead.`;
  }
  button.disabled = false;
  button.textContent = "Send Message";
});
const sentBox = document.getElementById("sent");
if (sentBox) sentBox.addEventListener("click", (e) => { if (e.target === sentBox || e.target.closest("button")) sentBox.close(); });

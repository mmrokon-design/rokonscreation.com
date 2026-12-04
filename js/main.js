const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Menu on tablet and phone */
const nav = document.getElementById("nav");
const burger = nav.querySelector(".burger");
const setMenu = (open) => { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); };
burger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.querySelector(".menu").addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
document.addEventListener("click", (e) => !nav.contains(e.target) && setMenu(false));

/* Appear on scroll. Hidden items sit a little off their place, so watch with a margin. */
const seen = new IntersectionObserver((items) => items.forEach((i) => {
  if (!i.isIntersecting) return;
  i.target.classList.add("seen");
  seen.unobserve(i.target);
}), { rootMargin: "60px 60px -40px 60px" });
$$(".ap-up, .ap-left").forEach((el) => seen.observe(el));

/* Moving rows: repeat the items until they fill the row twice, then slide */
$$("[data-ticker]").forEach((box) => {
  const ul = box.firstElementChild, items = [...ul.children];
  const set = ul.scrollWidth;
  const copies = Math.ceil((box.clientWidth || 600) / set) + 1;
  for (let n = 0; n < copies; n++) items.forEach((li) => {
    const c = li.cloneNode(true);
    c.setAttribute("aria-hidden", "true");
    ul.append(c);
  });
  if (calm) return;
  const to = `translateX(${-set}px)`;
  const run = ul.animate({ transform: box.classList.contains("r") ? [to, "none"] : ["none", to] },
    { duration: set / box.dataset.ticker * 1000, iterations: Infinity });
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return run.pause();
    $$("img", box).forEach((i) => { i.loading = "eager"; });
    run.play();
  }, { rootMargin: "300px" }).observe(box);
});

/* Rest the hero animation while it is off screen */
const hero = document.querySelector(".hero");
if (hero) new IntersectionObserver(([e]) => hero.classList.toggle("rest", !e.isIntersecting)).observe(hero);

/* Process cards slide in from the right as you scroll (desktop only) */
const steps = document.querySelector(".steps");
if (steps && !calm) {
  const wide = matchMedia("(min-width: 1300px)");
  let x = null, busy = false;
  const goal = () => {
    const top = steps.parentElement.getBoundingClientRect().top + steps.offsetTop;
    return Math.min(500, Math.max(-9, -9 + (top - 243) * 0.455));
  };
  const move = () => {
    if (!wide.matches) { steps.style.transform = ""; x = null; busy = false; return; }
    const g = goal();
    x = x === null ? g : x + (g - x) * 0.12;
    steps.style.transform = `translateX(${x.toFixed(2)}px)`;
    busy = Math.abs(g - x) > 0.1;
    if (busy) requestAnimationFrame(move);
  };
  const wake = () => { if (!busy) { busy = true; requestAnimationFrame(move); } };
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);
  wake();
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

/* Light that follows the pointer */
const dot = document.querySelector(".cursor");
if (!calm && matchMedia("(hover: hover) and (pointer: fine)").matches) {
  let tx = 0, ty = 0, cx = null, cy = null, on = false;
  const tick = () => {
    cx += (tx - cx) * 0.3; cy += (ty - cy) * 0.3;
    dot.style.transform = `translate(${cx}px, ${cy}px)`;
    on = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.2;
    if (on) requestAnimationFrame(tick);
  };
  addEventListener("pointermove", (e) => {
    tx = e.clientX; ty = e.clientY;
    if (cx === null) { cx = tx; cy = ty; }
    dot.style.opacity = 1;
    if (!on) { on = true; requestAnimationFrame(tick); }
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { dot.style.opacity = 0; });
}

/* Contact form: sent through FormSubmit to the address in the form's action */
const form = document.querySelector(".form");
if (form) form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = form.querySelector("button"), note = form.querySelector(".note-f");
  button.disabled = true;
  button.textContent = "Sending...";
  try {
    const r = await fetch(form.action.replace("formsubmit.co/", "formsubmit.co/ajax/"), {
      method: "POST", headers: { Accept: "application/json" }, body: new FormData(form),
    });
    const out = await r.json();
    if (!r.ok || String(out.success) !== "true") throw new Error(out.message);
    form.reset();
    note.textContent = "Message sent. I'll reply within 48 hours.";
  } catch {
    const mail = form.action.split("/").pop();
    note.innerHTML = `Your message wasn't sent. Please email <a href="mailto:${mail}">${mail}</a> instead.`;
  }
  button.disabled = false;
  button.textContent = "Send Message";
});

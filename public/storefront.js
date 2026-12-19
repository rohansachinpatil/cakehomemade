// Menu prices in rupees for 500 g. The first three entries match the featured photos in index.html.
window.cakes = [
  {id:"berry", name:"Strawberry Chantilly", price:1650, flavour:"Strawberry", image:"assets/berry-feature.webp",
   alt:"Pink cake with piped ivory swags and fresh strawberries", description:"Vanilla sponge layered with strawberry compote and light Chantilly cream, finished with fresh strawberries."},
  {id:"truffle", name:"Dark Chocolate Truffle", price:1750, flavour:"Chocolate", image:"assets/truffle-feature.webp",
   alt:"Dark chocolate cake with a crown of curls and cocoa truffles", description:"Dark chocolate sponge, bittersweet ganache and a crown of hand-rolled cocoa truffles."},
  {id:"gold", name:"Golden Vanilla", price:1550, flavour:"Vanilla", image:"assets/gold-feature.webp",
   alt:"Ivory cake with piped buttercream, gold pearls and a vanilla flower", description:"Vanilla bean sponge with a white chocolate filling, piped buttercream and delicate gold pearls."},
  {id:"vanilla", name:"Vanilla Celebration", price:1350, flavour:"Vanilla", image:"assets/vanilla.webp",
   alt:"Vanilla cake finished with gold pearls and ivory swirls", description:"Soft vanilla layers with classic vanilla bean buttercream, piped by hand."},
  {id:"cloud", name:"Strawberry Cloud", price:1250, flavour:"Strawberry", image:"assets/strawberry.webp",
   alt:"Strawberry cream cake with sliced berries", description:"Light sponge layered with fresh berry cream, topped with sliced strawberries and whipped cream."},
  {id:"cocoa", name:"Chocolate Daydream", price:1450, flavour:"Chocolate", image:"assets/chocolate.webp",
   alt:"Chocolate layer cake with ganache and chocolate curls", description:"A dark cocoa sponge with silky ganache between the layers and chocolate curls on top."}
];

(() => {
  const $ = selector => document.querySelector(selector);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const price = cake => "From ₹" + cake.price.toLocaleString("en-IN");
  const header = $(".topbar");
  const toggle = $("#toggle");
  const hero = $(".hero");
  const featured = $(".featured");
  const slides = [...document.querySelectorAll(".still")];
  const rotation = $("#rotation");
  const interval = 5000;
  let paused = motion.matches;
  let inView = true;
  let timer;
  let slide = 0;

  function setMenu(isOpen) {
    header.classList.toggle("open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  }
  toggle.addEventListener("click", () => setMenu(!header.classList.contains("open")));
  document.addEventListener("click", e => {
    if (!toggle.contains(e.target)) setMenu(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && header.classList.contains("open")) {
      setMenu(false);
      toggle.focus();
    }
  });
  header.addEventListener("focusout", e => {
    if (!header.contains(e.relatedTarget)) setMenu(false);
  });
  matchMedia("(min-width:800px)").addEventListener("change", () => setMenu(false));

  function scheduleSlide() {
    clearTimeout(timer);
    if (paused || document.hidden || !inView) return;
    timer = setTimeout(() => {
      if ($("dialog[open]") || header.classList.contains("open") ||
          featured.matches(":focus-visible") ||
          (matchMedia("(hover:hover)").matches && featured.matches(":hover"))) {
        scheduleSlide();
        return;
      }
      selectSlide(slide+1);
    }, interval);
  }
  function setPaused(value) {
    paused = value;
    rotation.classList.toggle("paused", paused);
    rotation.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
    featured.setAttribute("aria-live", paused ? "polite" : "off");
    scheduleSlide();
  }
  rotation.addEventListener("click", () => setPaused(!paused));
  document.addEventListener("visibilitychange", scheduleSlide);
  motion.addEventListener("change", () => setPaused(motion.matches));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .25;
      scheduleSlide();
    },{threshold:.25}).observe(hero);
  }
  function selectSlide(index) {
    slide = (index + slides.length) % slides.length;
    slides.forEach((item,i) => item.classList.toggle("current",i === slide));
    const cake = window.cakes[slide];
    featured.dataset.product = cake.id;
    featured.querySelector("b").textContent = cake.name;
    featured.querySelector("small").textContent = price(cake);
    $("#number").textContent = String(slide + 1).padStart(2,"0");
    $(".track").style.setProperty("--position",slide * 100 + "%");
    scheduleSlide();
    if (!motion.matches) featured.animate([{opacity:.3,transform:"translateY(5px)"},{opacity:1,transform:"none"}],{duration:420});
  }
  $("#prev").addEventListener("click", () => selectSlide(slide-1));
  $("#next").addEventListener("click", () => selectSlide(slide+1));
  let start;
  hero.addEventListener("touchstart", e => {
    clearTimeout(timer);
    start = e.touches.length === 1 && !e.target.closest("a,button") ? e.touches[0] : null;
  },{passive:true});
  hero.addEventListener("touchend", e => {
    scheduleSlide();
    if (!start) return;
    const dx = e.changedTouches[0].clientX-start.clientX;
    const dy = e.changedTouches[0].clientY-start.clientY;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy)*1.6)) selectSlide(slide + (dx<0?1:-1));
    start = null;
  },{passive:true});
  hero.addEventListener("touchcancel", scheduleSlide, {passive:true});
  setPaused(paused);
  selectSlide(0);

  // Catalogue and search both open the same product drawer.
  function productButton(cake,compact=false) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.product = cake.id;
    btn.className = compact ? "match" : "product";
    btn.setAttribute("aria-label",cake.name + ", " + price(cake) + ". Choose size");
    const image = new Image();
    image.loading = "lazy";
    image.src = cake.image;
    image.alt = cake.alt;
    const text = document.createElement("b");
    text.textContent = cake.name;
    const amount = document.createElement("small");
    amount.textContent = price(cake);
    const group = document.createElement("span");
    const icon = document.createElementNS("http://www.w3.org/2000/svg","svg");
    icon.setAttribute("class","icon");
    icon.setAttribute("aria-hidden","true");
    const use = document.createElementNS(icon.namespaceURI,"use");
    use.setAttribute("href",compact?"#diagonal":"#plus");
    icon.append(use);
    if(compact) {
      group.append(text,amount);
      btn.append(image,group,icon);
    } else {
      group.className = "product-image";
      group.append(image,icon);
      btn.append(group,text,amount);
    }
    return btn;
  }

  const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("wait");
      entry.target.classList.add("revealed");
      observer.unobserve(entry.target);
    }
  }, {rootMargin:"0px 0px -4% 0px"}) : null;
  function reveal(element) {
    if (motion.matches || !observer) return;
    element.classList.add("wait");
    observer.observe(element);
  }
  document.querySelectorAll("[data-rise]").forEach(reveal);

  const catalogue = $("#catalogue");
  const sort = $("#sort");
  const filters = [...document.querySelectorAll("[data-filter]")];
  function renderMenu() {
    const flavour = filters.find(button => button.getAttribute("aria-pressed")==="true").dataset.filter;
    const show = window.cakes.filter(item => !flavour || item.flavour === flavour);
    if (sort.value !== "default") show.sort((a,b) => (a.price - b.price)*(sort.value==="asc"?1:-1));
    $(".sorter").dataset.label = sort.selectedOptions[0].textContent;
    $("#results").textContent = show.length + " cakes, " + sort.selectedOptions[0].textContent;
    for(const old of catalogue.children) observer?.unobserve(old);
    const columns = matchMedia("(min-width:690px)").matches ? 3 : 2;
    catalogue.replaceChildren(...show.map((cake,i) => {
      const btn = productButton(cake);
      btn.style.setProperty("--delay",(i % columns) * 65 + "ms");
      reveal(btn);
      return btn;
    }));
  }
  filters.forEach(button => button.addEventListener("click", () => {
    filters.forEach(b => b.setAttribute("aria-pressed",String(b===button)));
    renderMenu();
  }));
  sort.addEventListener("change",renderMenu);
  renderMenu();

  const search = $("#search");
  const input = search.querySelector("input");
  function results() {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(word => !["cakes","cake"].includes(word));
    const matches = window.cakes.filter(cake => {
      const haystack = [cake.name,cake.flavour,cake.description].join(" ").toLowerCase();
      return terms.every(term => haystack.includes(term));
    });
    const list = $("#matches");
    list.replaceChildren(...matches.map(cake => productButton(cake,true)));
    if (!matches.length) {
      const note = document.createElement("p");
      note.textContent = "No cakes found. Try chocolate, vanilla or strawberry.";
      list.append(note);
    }
    search.scrollTop = 0;
  }
  $("#open-search").addEventListener("click", () => {
    input.value = "";
    results();
    search.showModal();
    input.focus();
  });
  $("#close-search").addEventListener("click", () => search.close());
  search.addEventListener("click", e => {
    if(e.target.closest("[data-product]") || e.target === search) search.close();
  });
  input.addEventListener("input",results);

  // Keep the original sentence intact for assistive technology. Preserve word wrapping.
  const paragraph = $(".welcome-copy");
  const copy = paragraph.textContent;
  const readerText = document.createElement("span");
  readerText.textContent = copy;
  readerText.className = "sr-only";
  const lines = document.createElement("span");
  lines.setAttribute("aria-hidden","true");
  const letters = [];
  for (const word of copy.split(" ")) {
    const token = document.createElement("span");
    token.className = "word";
    for (const letter of word) {
      const span = document.createElement("span");
      span.className = "letter";
      span.textContent = letter;
      letters.push(span);
      token.append(span);
    }
    lines.append(token," ");
  }
  paragraph.replaceChildren(readerText,lines);

  const custom = $("#custom");
  const stage = $(".stage");
  let lit = 0, pending = false;
  function paint() {
    pending = false;
    const vh = window.innerHeight;
    const y = Math.max(0,window.scrollY);
    const note = paragraph.getBoundingClientRect();
    const order = custom.getBoundingClientRect();
    const progress = (vh * .87 - note.top) / Math.max(.58 * vh, note.height);
    const to = Math.round(letters.length * Math.min(1,Math.max(0,progress)));
    header.classList.toggle("solid",y>35);
    while (lit < to) letters[lit++].classList.add("lit");
    while (lit > to) letters[--lit].classList.remove("lit");
    if (motion.matches) {
      stage.style.removeProperty("--drift");
      custom.style.removeProperty("--offset");
      return;
    }
    if(y <= hero.offsetHeight) stage.style.setProperty("--drift",Math.round(y*.14)+"px");
    if(order.top < vh && order.bottom>0) {
      const offset = ((vh-order.top)/(vh+order.height)-.5)*9;
      custom.style.setProperty("--offset",offset.toFixed(2)+"%");
    }
  }
  function queue() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(paint);
  }
  window.addEventListener("scroll",queue,{passive:true});
  window.addEventListener("resize",queue);
  window.addEventListener("pageshow",queue);
  document.fonts.ready.then(queue);
  motion.addEventListener("change",queue);
  paint();
})();

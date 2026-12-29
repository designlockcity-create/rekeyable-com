/* rekeyable.com draft — tiny static cart.
   No server, no app, no cost: the cart is kept in the browser (localStorage) and
   "Check out" sends the buyer to a Shopify cart permalink on lockcity.com:
   https://lockcity.com/cart/<variant_id>:<qty>,<variant_id>:<qty> */
(function () {
  var STORE = "https://lockcity.com";
  var KEY = "rekeyable-draft-cart-v1";
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { cart = {}; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return "$" + Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }


  // Split the combined variant dropdown into keying buttons, a Color dropdown
  // and a Shackle length dropdown. The original select stays (hidden) as the
  // source of truth, so cart and checkout links work exactly as before.
  var KEYINGS = ["Keyed Alike", "Keyed Different", "Master Keyed"];
  function partKind(p) {
    if (KEYINGS.indexOf(p) > -1) return "key";
    if (/["\u2033]|mm\b/.test(p)) return "shackle";
    return "color";
  }
  var SWATCH = { red: "#C8202F", yellow: "#F2C230", blue: "#1F5FB5", orange: "#F07A1A", green: "#2E8B3E", brown: "#6B4426", black: "#1E1E1E", purple: "#6A3FA0", clear: "#FFFFFF" };
  function buildPicker(card, sel) {
    var opts = $$("option", sel).map(function (o) {
      var parts = { key: null, color: null, shackle: null };
      (o.dataset.title || "").split(" / ").forEach(function (p) { if (p && p !== "Default Title") parts[partKind(p)] = p; });
      return { el: o, parts: parts, ok: !o.disabled };
    });
    if (!opts.length || !opts.some(function (x) { return x.parts.key; })) return;
    var uniq = function (k) { var seen = []; opts.forEach(function (x) { var v = x.parts[k]; if (v && seen.indexOf(v) < 0) seen.push(v); }); return seen; };
    var keys = KEYINGS.filter(function (k) { return uniq("key").indexOf(k) > -1; });
    var colors = uniq("color"), shackles = uniq("shackle");
    var cur = opts.filter(function (x) { return x.el.value === sel.value; })[0] || opts[0];
    var state = { key: cur.parts.key, color: cur.parts.color, shackle: cur.parts.shackle };

    var cimg = null; try { cimg = card.dataset.colorImg ? JSON.parse(card.dataset.colorImg) : null; } catch (e) {}
    if (cimg) Object.keys(cimg).forEach(function (c) { var i = new Image(); i.src = cimg[c]; });
    var wrap = document.createElement("div");
    wrap.className = "pick";
    var uid = sel.id || ("p" + Math.random().toString(36).slice(2));
    var h = '<div class="pick-row"><span class="pick-label">Keying</span><div class="key-btns" role="group" aria-label="Keying">' +
      keys.map(function (k) { return '<button type="button" class="key-btn" data-key="' + k + '" aria-pressed="false">' + k + '</button>'; }).join("") + '</div></div>';
    function dd(kind, label, list) {
      return '<label class="pick-row" for="' + uid + '-' + kind + '"><span class="pick-label">' + label + '</span><select id="' + uid + '-' + kind + '" class="var-select pick-' + kind + '" data-kind="' + kind + '">' +
        list.map(function (v) { return '<option>' + v.replace(/&/g, "&amp;").replace(/</g, "&lt;") + '</option>'; }).join("") + '</select></label>';
    }
    var esc = function (v) { return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); };
    if (colors.length) h += '<div class="pick-row"><span class="pick-label">Color: <b class="sw-name"></b></span><div class="swatches" role="group" aria-label="Color">' +
      colors.map(function (c) { var hex = SWATCH[c.toLowerCase()] || "#ccc"; return '<button type="button" class="swatch' + (c.toLowerCase() === "clear" ? " sw-clear" : "") + '" data-color="' + esc(c) + '" title="' + esc(c) + '" aria-label="' + esc(c) + '" aria-pressed="false" style="--sw:' + hex + '"></button>'; }).join("") + '</div></div>';
    if (shackles.length) h += dd("shackle", "Shackle length", shackles);
    wrap.innerHTML = h;
    sel.parentNode.insertBefore(wrap, sel);
    sel.hidden = true;
    var lbl = card.querySelector('label[for="' + sel.id + '"]'); if (lbl) lbl.hidden = true;

    function match(st) { return opts.filter(function (x) { return x.ok && (!st.key || x.parts.key === st.key) && (!st.color || x.parts.color === st.color) && (!st.shackle || x.parts.shackle === st.shackle); }); }
    function apply(changed) {
      var hit = match(state)[0];
      if (!hit) { // keep what was just picked, adjust the rest
        var st = {}; st[changed] = state[changed];
        hit = match(st)[0] || opts.filter(function (x) { return x.ok; })[0] || opts[0];
        state = { key: hit.parts.key, color: hit.parts.color, shackle: hit.parts.shackle };
      }
      $$(".key-btn", wrap).forEach(function (b) {
        var on = b.dataset.key === state.key;
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
        b.disabled = !match({ key: b.dataset.key, color: state.color, shackle: state.shackle }).length && !match({ key: b.dataset.key }).length;
      });
      $$("select[data-kind]", wrap).forEach(function (s) { s.value = state[s.dataset.kind]; });
      $$(".swatch", wrap).forEach(function (b) {
        var on = b.dataset.color === state.color;
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var nm = $(".sw-name", wrap); if (nm) nm.textContent = state.color || "";
      if (cimg && state.color && cimg[state.color]) { var im = $(".pcard-img img", card); if (im && im.getAttribute("src") !== cimg[state.color]) { im.setAttribute("src", cimg[state.color]); im.removeAttribute("srcset"); } }
      if (sel.value !== hit.el.value) { sel.value = hit.el.value; sel.dispatchEvent(new Event("change")); }
    }
    $$(".key-btn", wrap).forEach(function (b) { b.addEventListener("click", function () { state.key = b.dataset.key; apply("key"); }); });
    $$(".swatch", wrap).forEach(function (b) { b.addEventListener("click", function () { state.color = b.dataset.color; apply("color"); }); });
    $$("select[data-kind]", wrap).forEach(function (s) { s.addEventListener("change", function () { state[s.dataset.kind] = s.value; apply(s.dataset.kind); }); });
    apply("key");
  }

  // card controls: variant select updates price and the no-JS permalink
  $$(".pcard").forEach(function (card) {
    var sel = $(".var-select", card), now = $(".price-now", card), btn = $(".add-btn", card), qty = $(".qty-in", card);
    function sync() {
      var o = sel.options[sel.selectedIndex];
      now.textContent = money(o.dataset.price);
      btn.href = STORE + "/cart/" + o.value + ":" + (parseInt(qty.value, 10) || 1);
    }
    var firstOk = $$("option", sel).filter(function (o) { return !o.disabled; })[0];
    if (firstOk) sel.value = firstOk.value;
    if (!sel.hidden) buildPicker(card, sel);
    sel.addEventListener("change", sync); qty.addEventListener("input", sync); sync();
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      var o = sel.options[sel.selectedIndex], q = Math.max(1, parseInt(qty.value, 10) || 1), id = o.value;
      var title = $(".pcard-title a", card).textContent.trim();
      var img = $(".pcard-img img", card).getAttribute("src");
      if (cart[id]) cart[id].qty += q;
      else cart[id] = { qty: q, title: title, variant: sel.hidden || o.dataset.title === "Default Title" ? "" : o.dataset.title, price: o.dataset.price, img: img };
      save(); render(); openDrawer();
    });
  });

  var drawer = $("#drawer"), shade = $("#drawerShade"), body = $("#drawerBody");
  function openDrawer() { drawer.hidden = false; shade.hidden = false; }
  function closeDrawer() { drawer.hidden = true; shade.hidden = true; }
  $("#cartOpen").addEventListener("click", function () { closeMenu(); openDrawer(); });
  $("#cartClose").addEventListener("click", closeDrawer);
  shade.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDrawer(); });

  function render() {
    var ids = Object.keys(cart), count = 0, sub = 0;
    if (!ids.length) body.innerHTML = '<p class="cart-empty">Your cart is empty. Pick a keying option on a product card and choose Add to cart.</p>';
    else body.innerHTML = ids.map(function (id) {
      var c = cart[id]; count += c.qty; sub += c.qty * c.price;
      return '<div class="ci" data-id="' + id + '"><img src="' + c.img + '" alt=""><div><h4>' + c.title + '</h4>' + (c.variant ? '<small>' + c.variant + '</small>' : '') +
        '<div class="ci-q"><button type="button" data-a="dec" aria-label="Fewer">−</button><span>' + c.qty + '</span><button type="button" data-a="inc" aria-label="More">+</button><button type="button" class="ci-rm" data-a="rm">Remove</button></div></div><b>' + money(c.qty * c.price) + '</b></div>';
    }).join("");
    $("#cartCount").textContent = count; $("#drawerSub").textContent = money(sub);
    $("#checkoutBtn").href = ids.length ? STORE + "/cart/" + ids.map(function (id) { return id + ":" + cart[id].qty; }).join(",") : STORE + "/cart";
  }
  body.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-a]"); if (!b) return;
    var id = b.closest(".ci").dataset.id, a = b.dataset.a;
    if (a === "inc") cart[id].qty++; else if (a === "dec") { cart[id].qty--; if (cart[id].qty < 1) delete cart[id]; } else delete cart[id];
    save(); render();
  });
  render();

  // hamburger: checkbox does the open/close (works without JS). JS closes it
  // on Escape, after a nav click, and when the cart opens.
  var navToggle = $("#navToggle");
  function closeMenu() { if (navToggle) navToggle.checked = false; }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  $$("#mainNav a").forEach(function (a) { a.addEventListener("click", closeMenu); });

  // catalog filters
  var chips = $$(".chip");
  if (chips.length) {
    var state = { brand: "", mat: "" };
    chips.forEach(function (ch) {
      ch.addEventListener("click", function () {
        state[ch.dataset.filter] = ch.dataset.val;
        chips.filter(function (c) { return c.dataset.filter === ch.dataset.filter; }).forEach(function (c) { c.classList.toggle("on", c === ch); });
        var shown = 0, all = $$(".pcard");
        all.forEach(function (c) {
          var ok = (!state.brand || c.dataset.brand === state.brand) && (!state.mat || c.dataset.mat === state.mat);
          c.hidden = !ok; if (ok) shown++;
        });
        $("#resultCount").textContent = "Showing " + shown + " of " + all.length;
      });
    });
  }
})();

/* Home D shop: filters (brand + keying + body width) over all models; the grid shows a limited
   number at a time so the home page stays manageable. "Show more" reveals the rest; "See all" links to the catalog. */
(function () {
  var grid = document.getElementById("catalogGrid");
  if (!grid) return;
  var chips = Array.prototype.slice.call(document.querySelectorAll(".fchip"));
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".pcard"));
  var page = grid.dataset.show === "all" ? Infinity : (parseInt(grid.dataset.show, 10) || 12);
  var limit = page;
  var state = { brand: "", keys: "", width: "" };
  var count = document.getElementById("resultCount");
  var more = document.getElementById("showMore");
  var empty = document.getElementById("emptyMsg");

  function render() {
    var matched = cards.filter(function (c) {
      var keys = (c.dataset.keys || "").split(" ");
      return (!state.brand || c.dataset.brand === state.brand) && (!state.keys || keys.indexOf(state.keys) >= 0) && (!state.width || c.dataset.width === state.width);
    });
    cards.forEach(function (c) { c.hidden = true; });
    matched.slice(0, limit).forEach(function (c) { c.hidden = false; });
    var shown = Math.min(limit, matched.length);
    var filtered = state.brand || state.keys || state.width;
    count.textContent = page === Infinity
      ? "Showing " + matched.length + " of " + cards.length + (filtered ? " matching" : "")
      : "Showing " + shown + " of " + matched.length + (filtered ? " matching" : "") + " (" + cards.length + " models)";
    empty.hidden = matched.length > 0;
    if (more) more.hidden = matched.length <= limit;
    if (more && !more.hidden) more.textContent = "Show more on this page (" + (matched.length - shown) + " more)";
  }
  chips.forEach(function (ch) {
    ch.addEventListener("click", function () {
      state[ch.dataset.filter] = ch.dataset.val;
      chips.filter(function (c) { return c.dataset.filter === ch.dataset.filter; }).forEach(function (c) { c.classList.toggle("on", c === ch); });
      limit = page;
      render();
    });
  });
  if (more) more.addEventListener("click", function () {
    limit = cards.length;
    render();
    var first = cards.filter(function (c) { return !c.hidden; })[page];
    if (first) first.scrollIntoView({ block: "start", behavior: "smooth" });
  });
  render();
})();

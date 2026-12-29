(function () {
  const games = window.MBG_GAMES || [];
  const grid = document.getElementById("games-grid");
  const searchEl = document.getElementById("search");
  const chips = document.querySelectorAll(".chip[data-cat]");
  const contBar = document.getElementById("continue-bar");
  const statPlays = document.getElementById("stat-plays");

  let activeCat = "all";
  let query = "";

  function getTotalPlays() {
    return games.reduce((sum, g) => sum + MBG.getPlays(g.slug), 0);
  }

  function renderContinue() {
    const lastSlug = MBG.getLastPlayed();
    const g = games.find((x) => x.slug === lastSlug);
    if (!g || !contBar) return;
    contBar.classList.remove("hidden");
    contBar.innerHTML = `
      <div><strong>Lanjut main:</strong> ${g.emoji} ${g.title}</div>
      <a class="play-pill" style="text-decoration:none;" href="games/${g.slug}/index.html">Main Lagi →</a>
    `;
  }

  function formatBest(slug) {
    const b = MBG.getHighScore(slug);
    if (!b) return "Baru";
    return slug === "wild-west-draw" ? `${b} ms` : `Best ${b.toLocaleString("id-ID")}`;
  }

  function render() {
    const q = query.trim().toLowerCase();
    const list = games.filter((g) => {
      if (activeCat !== "all" && g.category !== activeCat) return false;
      if (!q) return true;
      return (g.title + " " + g.desc + " " + g.badge).toLowerCase().includes(q);
    });

    if (!list.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:30px;">Tidak ada game yang cocok dengan "${query}".</div>`;
      return;
    }

    grid.innerHTML = list.map((g) => `
      <a class="card" href="games/${g.slug}/index.html">
        <div class="card-thumb" style="background:${g.gradient};">
          <img src="${g.thumb}" alt="Ilustrasi ${g.title}" loading="lazy" />
          <span class="card-badge">${g.badge}</span>
          <span class="card-best">${formatBest(g.slug)}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${g.title}</h3>
          <p class="card-desc">${g.desc}</p>
          <div class="card-foot">
            <span class="card-ctrl">${g.controls}</span>
            <span class="play-pill">Mainkan</span>
          </div>
        </div>
      </a>
    `).join("");

    if (statPlays) statPlays.textContent = getTotalPlays().toLocaleString("id-ID");
  }

  chips.forEach((c) => {
    c.addEventListener("click", () => {
      chips.forEach((x) => x.classList.remove("active"));
      c.classList.add("active");
      activeCat = c.getAttribute("data-cat");
      MBG.audio.click();
      render();
    });
  });

  if (searchEl) {
    searchEl.addEventListener("input", () => {
      query = searchEl.value;
      render();
    });
  }

  renderContinue();
  render();
})();

(() => {
  const picker = document.querySelector(".teardown-picker");
  if (!picker) return;

  const cases = Array.from(picker.querySelectorAll("[data-teardown-tab]"), (tab) => ({
    tab,
    panel: document.getElementById(tab.hash.slice(1)),
  }));
  if (!cases.length || cases.some(({ panel }) => !panel)) return;

  picker.setAttribute("role", "tablist");
  for (const { tab, panel } of cases) {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
  }

  function selectCase(current) {
    for (const item of cases) {
      const selected = item === current;
      item.tab.setAttribute("aria-selected", String(selected));
      item.tab.tabIndex = selected ? 0 : -1;
      item.panel.hidden = !selected;
    }
  }

  function selectAtHash() {
    const current = cases.find(({ tab }) => tab.hash === window.location.hash);
    if (current) selectCase(current);
    else if (!window.location.hash || window.location.hash === "#grok") selectCase(cases[0]);
  }

  function activate(current) {
    selectCase(current);
    if (window.location.hash !== current.tab.hash) {
      window.history.replaceState(window.history.state, "", current.tab.hash);
    }
  }

  cases.forEach((current, index) => {
    current.tab.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activate(current);
    });

    current.tab.addEventListener("keydown", (event) => {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        activate(current);
        return;
      }

      const target = {
        ArrowRight: (index + 1) % cases.length,
        ArrowLeft: (index + cases.length - 1) % cases.length,
        Home: 0,
        End: cases.length - 1,
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      const next = cases[target];
      activate(next);
      next.tab.focus();
    });
  });

  selectCase(cases[0]);
  selectAtHash();
  window.addEventListener("hashchange", selectAtHash);
})();

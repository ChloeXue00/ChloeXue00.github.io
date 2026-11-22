const automationLaunch = document.querySelector("[data-automation-launch]");
const automationPlayer = document.getElementById("automation-player");

if (automationLaunch && automationPlayer) {
  const frame = automationPlayer.querySelector("iframe");
  const title = automationPlayer.querySelector("h4");
  const close = automationPlayer.querySelector("[data-automation-close]");

  automationLaunch.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!frame.hasAttribute("src")) frame.src = automationLaunch.href;
    automationLaunch.setAttribute("aria-expanded", "true");
    automationPlayer.hidden = false;
    title.focus({ preventScroll: true });
    automationPlayer.scrollIntoView({ block: "start" });
  });

  close.addEventListener("click", () => {
    automationPlayer.hidden = true;
    automationLaunch.setAttribute("aria-expanded", "false");
    automationLaunch.focus({ preventScroll: true });
    automationLaunch.scrollIntoView({ block: "center" });
  });
}

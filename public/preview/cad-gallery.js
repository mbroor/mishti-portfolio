/* Selectable CAD gallery. Original STL geometry is served as local GLB files. */
(() => {
  "use strict";
  const gallery = document.querySelector(".cad-gallery");
  if (!gallery) return;
  const options = [...gallery.querySelectorAll("[data-cad-model]")];
  const viewport = gallery.querySelector("[data-cad-viewport]");
  const render = gallery.querySelector("[data-cad-render]");
  const host = gallery.querySelector("[data-cad-viewer-host]");
  const title = gallery.querySelector("[data-cad-current-title]");
  const config = gallery.querySelector("[data-cad-current-config]");
  const status = gallery.querySelector("[data-cad-status]");
  const toggle = gallery.querySelector("[data-cad-toggle]");
  const reset = gallery.querySelector("[data-cad-reset]");
  if (!options.length || ![viewport,render,host,title,config,status,toggle,reset].every(Boolean)) return;
  let selected = options[0];
  let interactive = false;
  let activeViewer = null;
  let modulePromise = null;
  let modelTimeout = null;
  const prompt = "Choose any design, then select View in 3D to rotate and zoom.";
  const cameraOrbit = "25deg 32deg auto";
  function clearModelTimeout() {
    if (modelTimeout !== null) {
      window.clearTimeout(modelTimeout);
      modelTimeout = null;
    }
  }
  function removeViewer() {
    clearModelTimeout();
    viewport.classList.remove("cad-viewer-ready");
    if (activeViewer) activeViewer.remove();
    activeViewer = null;
    reset.hidden = true;
  }
  function end3D(message=prompt) {
    interactive = false;
    removeViewer();
    toggle.textContent = "View in 3D";
    toggle.setAttribute("aria-pressed","false");
    toggle.disabled = false;
    status.textContent = message;
  }
  function ensureModule() {
    if (customElements.get("model-viewer")) return Promise.resolve();
    if (modulePromise) return modulePromise;
    // Load only when a visitor asks to inspect a model. Static renders work offline.
    modulePromise = new Promise((resolve,reject) => {
      const script = document.createElement("script");
      script.type = "module";
      script.src = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js";
      let timeout = window.setTimeout(() => {
        script.remove();
        reject(new Error("3D component timed out"));
      },15000);
      script.onerror = () => {
        clearTimeout(timeout);
        script.remove();
        reject(new Error("3D component unavailable"));
      };
      script.onload = () => {
        customElements.whenDefined("model-viewer").then(() => {
          clearTimeout(timeout);
          resolve();
        });
      };
      document.head.appendChild(script);
    }).catch(error => {
      modulePromise = null;
      throw error;
    });
    return modulePromise;
  }
  function showViewer() {
    if (!interactive || !customElements.get("model-viewer")) return;
    removeViewer();
    const v = document.createElement("model-viewer");
    v.className = "cad-model-viewer";
    v.setAttribute("src",selected.dataset.cadModel);
    v.setAttribute("alt","Interactive 3D CAD model: "+selected.dataset.cadTitle);
    v.setAttribute("camera-controls","");
    v.setAttribute("camera-orbit",cameraOrbit);
    v.setAttribute("interaction-prompt","none");
    v.setAttribute("touch-action","pan-y");
    v.setAttribute("loading","eager");
    v.setAttribute("shadow-intensity","0.5");
    v.setAttribute("exposure","1");
    v.setAttribute("poster",selected.dataset.cadPreview);
    v.setAttribute("tabindex","0");
    activeViewer = v;
    status.textContent = "Loading "+selected.dataset.cadTitle+" in 3D…";
    v.addEventListener("load",() => {
      if (!interactive || activeViewer !== v) return;
      clearModelTimeout();
      viewport.classList.add("cad-viewer-ready");
      reset.hidden = false;
      status.textContent = "Drag to rotate. Scroll or pinch to zoom. Keyboard controls are available when the viewer is focused.";
    },{once:true});
    v.addEventListener("error",() => {
      if (activeViewer === v) end3D("The interactive viewer could not load this model. The accurate static CAD render remains available.");
    },{once:true});
    modelTimeout = window.setTimeout(() => {
      if (activeViewer === v) end3D("The 3D view timed out. You can still inspect the static render or try 3D again.");
    },16000);
    host.append(v);
  }
  function select(option) {
    if (selected === option && option.getAttribute("aria-pressed")==="true") return;
    selected = option;
    for (const button of options) button.setAttribute("aria-pressed",String(button===selected));
    config.textContent = selected.dataset.cadConfig;
    title.textContent = selected.dataset.cadTitle;
    render.src = selected.dataset.cadPreview;
    render.alt = "CAD render of "+selected.dataset.cadTitle;
    if (interactive && customElements.get("model-viewer")) showViewer();
    else status.textContent = interactive ? "Loading the interactive viewer…" : prompt;
  }
  for (const option of options) option.addEventListener("click",() => select(option));
  toggle.addEventListener("click",async () => {
    if (interactive) {end3D();return;}
    interactive=true;
    toggle.setAttribute("aria-pressed","true");
    toggle.textContent="Show static render";
    status.textContent="Preparing the interactive viewer…";
    try {
      await ensureModule();
      if (interactive) showViewer();
    } catch {
      if (interactive) end3D("Interactive 3D is unavailable here. The static CAD images and original STL files are still available.");
    }
  });
  reset.addEventListener("click",() => {
    if (!activeViewer) return;
    activeViewer.setAttribute("camera-orbit", cameraOrbit);
    activeViewer.setAttribute("field-of-view","auto");
    if (typeof activeViewer.jumpCameraToGoal === "function") activeViewer.jumpCameraToGoal();
  });
})();
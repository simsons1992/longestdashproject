// Shows the DealerZone car card on top of the current page, in an iframe that
// loads only the card (?embed). The frame is hidden, not removed, on close: it
// stays ready for the next car and pending writes are not cut off.

let frame = null;
let onCloseCallback = () => {};

function hideFrame() {
  frame.classList.remove("is-open");
  frame.blur();
  window.focus();
}

window.addEventListener("message", (event) => {
  if (!frame || event.source !== frame.contentWindow) return;
  if (event.data?.type === "car-frame:ready") {
    frame.classList.add("is-open");
    frame.contentWindow.focus();
  } else if (event.data?.type === "car-frame:close") {
    hideFrame();
    onCloseCallback(); // orders may have changed inside the frame
  }
});

function openCarFrame(carId, onClose) {
  onCloseCallback = onClose;
  if (frame) {
    frame.contentWindow.postMessage({ type: "car-frame:open", id: carId }, location.origin);
    return;
  }
  const url = new URL("./DealerZone/index.html", import.meta.url);
  url.searchParams.set("embed", "1");
  url.searchParams.set("car", carId);
  frame = document.createElement("iframe");
  frame.className = "car-frame";
  frame.title = "Car card";
  frame.allow = "clipboard-write"; // for Copy details
  frame.src = url.href;
  document.body.appendChild(frame);
}

export { openCarFrame };

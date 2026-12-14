import type PhotoSwipeLightbox from "photoswipe/lightbox";
/** Native video content in the same PhotoSwipe sequence as original photos. */
export function configureVideoLightbox(
  lightbox: PhotoSwipeLightbox,
  label: string,
) {
  lightbox.addFilter("itemData", (data) => {
    const element = data.element;
    if (element?.dataset.galleryVideoSrc) {
      data.type = "video";
      data.videoSrc = element.dataset.galleryVideoSrc;
      data.videoPoster = element.dataset.galleryVideoPoster || "";
      data.width = 1600;
      data.height = 900;
      data.w = 1600;
      data.h = 900;
    }
    return data;
  });
  lightbox.on("contentLoad", (event) => {
    const { content } = event;
    if (content.data.type !== "video") return;
    event.preventDefault();
    const container = document.createElement("div");
    container.className = "pswp__video-container";
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "none";
    video.setAttribute("aria-label", label);
    video.src = String(content.data.videoSrc);
    if (content.data.videoPoster)
      video.poster = String(content.data.videoPoster);
    video.style.cssText =
      "width:100%;height:100%;object-fit:contain;display:block;";
    container.append(video);
    content.element = container;
    content.state = "loaded";
  });
  const pause = (content: { element?: HTMLElement }) =>
    content.element?.querySelector("video")?.pause();
  lightbox.on("contentDeactivate", ({ content }) => {
    if (content.data.type === "video") pause(content);
  });
  lightbox.on("contentRemove", ({ content }) => {
    if (content.data.type === "video") pause(content);
  });
  lightbox.on("contentDestroy", ({ content }) => {
    if (content.data.type !== "video") return;
    const video = content.element?.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  });
  lightbox.on("close", () => {
    lightbox.pswp?.element
      ?.querySelectorAll("video")
      .forEach((video) => video.pause());
  });
  // Native playback controls must remain clickable. Swipe/arrow navigation in
  // PhotoSwipe is retained; controls occupy the bottom of the fitted video.
  lightbox.addFilter("preventPointerEvent", (prevent, event) =>
    event.target instanceof HTMLVideoElement ? false : prevent,
  );
}

/** Extract a real, uncropped frame without uploading/transcoding the original. */
export function posterTime(duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0)
    throw new Error("Не удалось определить длительность видео.");
  // Avoid the first black frame; stay within even very short clips.
  return Math.min(1, duration / 2);
}
export function createVideoPoster(source: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    let settled = false;
    const timer = window.setTimeout(
      () =>
        finish(
          undefined,
          "Видео не успело загрузить кадр за 45 секунд. Оригинал сохранён.",
        ),
      45000,
    );
    function finish(blob?: Blob, message?: string) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onseeked = null;
      video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
      if (blob) resolve(blob);
      else reject(new Error(message || "Не удалось создать обложку."));
    }
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadedmetadata = () => {
      try {
        video.currentTime = posterTime(video.duration);
      } catch {
        finish(
          undefined,
          "Формат или длительность видео не поддерживается браузером.",
        );
      }
    };
    video.onseeked = () => {
      try {
        if (!video.videoWidth || !video.videoHeight) throw new Error();
        const scale = Math.min(
          1,
          1000 / Math.max(video.videoWidth, video.videoHeight),
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error();
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => (blob ? finish(blob) : finish(undefined)),
          "image/webp",
          0.82,
        );
      } catch {
        finish(
          undefined,
          "Браузер не смог прочитать кадр. Выберите обложку вручную или попробуйте другой браузер.",
        );
      }
    };
    video.onerror = () =>
      finish(
        undefined,
        "Видео недоступно или его кодек не поддерживается браузером. Оригинал сохранён.",
      );
    video.src = source;
    video.load();
  });
}

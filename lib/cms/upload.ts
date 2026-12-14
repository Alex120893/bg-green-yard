// No credentials or signed upload URLs may be included in error messages.
export async function prepareUpload(file: Blob): Promise<Blob> {
  if (!file.size || file.size > 50 * 1024 * 1024) {
    throw new Error("Файл пустой или превышает 50 МБ.");
  }
  try {
    // Android's picker may provide a provider-backed File URI. Read it before
    // creating a draft, then send a standalone Blob rather than that live URI.
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength !== file.size) throw new Error("Incomplete read");
    return new Blob([bytes], { type: file.type });
  } catch {
    throw new Error(
      "READ: телефон не смог прочитать файл. Сохраните его в «Загрузки» на телефоне и выберите заново.",
    );
  }
}

export function sendUpload(
  url: string,
  blob: Blob,
  progress: (value: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", blob.type);
    xhr.timeout = 300000;
    xhr.upload.onprogress = (event) =>
      progress(
        event.lengthComputable
          ? Math.round((event.loaded / event.total) * 100)
          : 0,
      );
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      reject(
        new Error(
          `STORAGE_HTTP_${xhr.status}: облачное хранилище отклонило файл. Повторная загрузка автоматически не запускалась.`,
        ),
      );
    };
    xhr.onerror = () =>
      reject(
        new Error(
          "STORAGE_NETWORK: браузер не получил ответ от облачного хранилища. Возможны блокировка запроса, сбой чтения или соединения; статус отправки неизвестен.",
        ),
      );
    xhr.ontimeout = () =>
      reject(
        new Error(
          "STORAGE_TIMEOUT: облако не ответило за 5 минут; статус отправки неизвестен.",
        ),
      );
    xhr.onabort = () =>
      reject(new Error("STORAGE_ABORT: отправка прервана браузером."));
    try {
      xhr.send(blob);
    } catch {
      reject(new Error("STORAGE_SEND: браузер не смог начать отправку файла."));
    }
  });
}

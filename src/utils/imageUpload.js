const MAX_IMAGE_BYTES = 500 * 1024;

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("Image compression failed.")),
      "image/jpeg",
      quality,
    );
  });
}

export async function prepareImage(file) {
  if (file.size <= MAX_IMAGE_BYTES) return file;
  if (!window.createImageBitmap) {
    throw new Error(
      "This browser cannot resize images. Try a recent browser.",
    );
  }

  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error(
      "Image processing is unavailable in this browser.",
    );
  }

  let scale = Math.min(
    1,
    1800 / Math.max(bitmap.width, bitmap.height),
  );
  let quality = 0.88;
  let blob = null;

  for (let attempt = 0; attempt < 16; attempt += 1) {
    canvas.width = Math.max(
      1,
      Math.round(bitmap.width * scale),
    );
    canvas.height = Math.max(
      1,
      Math.round(bitmap.height * scale),
    );
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
      bitmap,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    blob = await canvasToBlob(canvas, quality);

    if (blob.size <= MAX_IMAGE_BYTES) break;
    if (quality > 0.48) {
      quality = Math.max(0.4, quality - 0.12);
    } else {
      scale *= 0.82;
      quality = 0.78;
    }
  }

  bitmap.close();
  if (!blob || blob.size > MAX_IMAGE_BYTES) {
    throw new Error(
      "This image could not be reduced below 500 KB.",
    );
  }

  const baseName =
    file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${baseName}.jpg`, {
    type: "image/jpeg",
    lastModified: file.lastModified,
  });
}

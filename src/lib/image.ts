import { apiRequest } from "@/lib/api-client";

export type UploadImageOptions = {
  maxSize?: number;
  quality?: number;
  name?: string;
};

/**
 * Reads an image file in the browser, scales it down and returns a JPEG data
 * URL ready to be sent to the backend upload endpoint.
 */
function fileToCompressedDataUrl(
  file: File,
  options: { maxSize?: number; quality?: number } = {},
): Promise<string> {
  const { maxSize = 800, quality = 0.8 } = options;

  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file."));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error("That image is larger than 8 MB. Please choose a smaller one."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that image file."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("That image could not be opened."));
      image.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Your browser could not process that image."));
          return;
        }

        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an image in the browser, uploads it to ImgBB through the
 * GreenBasket API, and returns the hosted image URL to store on the record.
 */
export async function uploadImageToImgbb(
  file: File,
  options: UploadImageOptions = {},
): Promise<string> {
  const dataUrl = await fileToCompressedDataUrl(file, {
    maxSize: options.maxSize,
    quality: options.quality,
  });

  const { url } = await apiRequest<{ url: string }>("/api/uploads/image", {
    method: "POST",
    json: {
      image: dataUrl,
      name: options.name || file.name,
    },
  });

  if (typeof url !== "string" || !/^https?:\/\//i.test(url)) {
    throw new Error("The image upload did not return a valid image URL.");
  }

  return url;
}

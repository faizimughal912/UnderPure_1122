// Cloudinary Image Optimization Helper
// Transforms raw Cloudinary URLs to optimized versions with width, quality, and format

const CLOUDINARY_BASE = "res.cloudinary.com";

/**
 * Optimize a Cloudinary image URL by injecting transformation parameters.
 * @param {string} url - Original Cloudinary URL
 * @param {object} opts - { width, height, quality, format }
 * @returns {string} Optimized URL or original if not Cloudinary
 */
export function optimizeCloudinaryUrl(url, opts = {}) {
  if (!url || typeof url !== "string") return url || "";
  if (url.includes(CLOUDINARY_BASE) && url.includes("/upload/")) {
    const { width = 400, height, quality = "auto", format = "auto" } = opts;
    const transforms = [`q_${quality}`, `f_${format}`];
    if (width) transforms.push(`w_${width}`);
    if (height) transforms.push(`h_${height}`);
    transforms.push("c_limit"); // scale down, don't upscale
    const transformStr = transforms.join(",");
    return url.replace("/upload/", `/upload/${transformStr}/`);
  }
  return url;
}

/**
 * Get optimized image URL for product cards (thumbnail size)
 */
export function getProductCardImage(url) {
  return optimizeCloudinaryUrl(url, { width: 400, height: 500, quality: "auto:good", format: "auto" });
}

/**
 * Get optimized image URL for product detail (medium size)
 */
export function getProductDetailImage(url) {
  return optimizeCloudinaryUrl(url, { width: 800, height: 1000, quality: "auto:best", format: "auto" });
}

/**
 * Get optimized image URL for small avatars/thumbnails
 */
export function getThumbnailImage(url) {
  return optimizeCloudinaryUrl(url, { width: 120, height: 120, quality: "auto:eco", format: "auto" });
}

/**
 * Generate a responsive srcset for Cloudinary images to load smaller sizes on mobile devices.
 */
export function getCloudinarySrcSet(url, widths = [200, 300, 400, 600, 800]) {
  if (!url || typeof url !== "string" || !url.includes(CLOUDINARY_BASE) || !url.includes("/upload/")) {
    return "";
  }
  return widths
    .map(w => {
      const optimized = optimizeCloudinaryUrl(url, { width: w, quality: "auto:good", format: "auto" });
      return `${optimized} ${w}w`;
    })
    .join(", ");
}


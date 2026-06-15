/**
 * Checks if a size object is marked as disabled.
 * Handles cases where disabled might be a boolean, string, or number.
 * @param {Object} sizeObj - The size object from inventory.
 * @returns {boolean} True if the size is disabled.
 */
export function isSizeDisabled(sizeObj) {
  if (!sizeObj) return false;
  const d = sizeObj.disabled;
  return d === true || d === "true" || d === 1 || d === "1";
}

/**
 * Checks if a product has at least one active (non-disabled) size across all its inventory colors.
 * If a product has no inventory data, it is considered visible (active).
 * @param {Object} product - The product object with an optional `inventory` array.
 * @returns {boolean} True if the product should be visible to customers.
 */
export function hasActiveSizes(product) {
  const inv = product?.inventory;
  // No inventory data means the product has no size-disable restrictions
  if (!inv || !Array.isArray(inv) || inv.length === 0) return true;

  // Check if at least one size across all color variants is NOT disabled
  return inv.some(colorVariant => {
    const sizes = colorVariant?.sizes;
    if (!sizes || !Array.isArray(sizes) || sizes.length === 0) return true;
    return sizes.some(s => !isSizeDisabled(s));
  });
}

/**
 * Filters an array of products, removing those where all sizes are disabled.
 * @param {Array} products - Array of product objects.
 * @returns {Array} Filtered array with only customer-visible products.
 */
export function filterVisibleProducts(products) {
  if (!Array.isArray(products)) return [];
  return products.filter(hasActiveSizes);
}

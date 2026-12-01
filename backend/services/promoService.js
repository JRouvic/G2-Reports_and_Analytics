import * as promoModel from '../models/promoModel.js';

export class PromoError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.status = status;
    }
}

const today = promoModel.localToday;

const doesPromoExist = async (code) => {
    const existing = await promoModel.findPromoByCode(code);
    if (existing.length > 0) {
        return { result: true, promo: existing[0] };
    }
    return { result: false, promo: undefined };
}


// get all
export const fetchAllPromos = async () => {
    const promos = await promoModel.fetch();
    return promos;
}

// insert
export const createPromo = async (promo) => {
    if (!promo.code || !promo.code.trim()) {
       throw new PromoError('Promo code is required.');
    }

   if (!(Number(promo.value) > 0)) {
        throw new PromoError('Value must be greater than 0.');
    }

    if (promo.type === '%' && Number(promo.value) > 100) {
        throw new PromoError('Percent cannot exceed 100.');
   }

    if (!promo.expires_on) {
        throw new PromoError('Expiry date is required.');
    }

    if (promo.expires_on <= today()) {
        throw new PromoError('Expiry date must be after today.');
    }

    const existing = await doesPromoExist(promo.code.trim().toUpperCase());
    if (existing.result) {
        throw new PromoError('This code already exists.', 409);
    }

    await promoModel.insert({
        code:        promo.code.trim().toUpperCase(),
        type:        promo.type,
        value:       Number(promo.value),
        minOrder:    Number(promo.min_order) || 0,
        expiresOn:   promo.expires_on,
        usageLimit:  promo.usage_limit ? Number(promo.usage_limit) : null,
        oncePerUser: promo.once_per_user ? 1 : 0,
    });

    return 'Promo code created.';
}

// toggle
export const togglePromo = async (code, enabled) => {
    if (typeof enabled !== 'boolean') {
        throw new PromoError('"enabled" must be true or false.');
    }

    code = String(code).trim().toUpperCase();
    const existing = await doesPromoExist(code);

    if (!existing.result) {
        throw new PromoError('Promo code does not exist.', 404);
    }

    await promoModel.update({ code, enabled });
    return `Promo code ${enabled ? 'enabled' : 'disabled'}.`;
}

// delete
export const deletePromo = async (code) => {
    code = String(code).trim().toUpperCase();
    const existing = await doesPromoExist(code);
    if (!existing.result) {
        throw new PromoError('Promo code does not exist.', 404);
    }

    await promoModel.remove(code);
    return 'Promo code deleted.';
}

// validate
export const validatePromo = async (code, subtotal, userId) => {
    if (!code) {
        throw new PromoError('Promo code is required.');
    }

    const existing = await doesPromoExist(code.trim().toUpperCase());
    if (!existing.result) {
        throw new PromoError('This promo code is invalid or has expired.', 404);
    }

    const p = existing.promo;
    if (!p.enabled || p.expires_on <= today()) {
        throw new PromoError('This promo code is invalid or has expired.', 404);
    }

    if (p.usage_limit && p.used_count >= p.usage_limit) {
      throw new PromoError('This promo code has reached its usage limit.', 409);
    }

    if (!(Number(subtotal) >= 0)) {
        throw new PromoError('Subtotal must be a number.');
    }

    if (Number(subtotal) < Number(p.min_order)) {
        throw new PromoError(`Minimum order for this code is ₱${Number(p.min_order).toFixed(2)}.`);
    }

    if (p.once_per_user && userId && await promoModel.userAlreadyUsed(p.code, userId)) {
        throw new PromoError('You have already used this promo code.', 409);
    }

    return p;
}
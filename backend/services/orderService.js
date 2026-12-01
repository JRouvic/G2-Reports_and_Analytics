import * as orderModel from '../models/orderModel.js';
import * as orderItemModel from '../models/orderItemModel.js';
import * as orderLogModel  from '../models/orderLogModel.js';
import * as itemModel from '../models/itemModel.js';
import * as promoModel from '../models/promoModel.js';
import { PromoError } from './promoService.js';
import * as riderModel     from '../models/riderModel.js';

const today = () => new Date().toISOString().slice(0, 10);

const doesOrderExist = async (id) => {
    const existing = await orderModel.findOrderById(id);
    if (existing.length > 0) {
        return { result: true, order: existing[0] };
    }
    return { result: false, order: undefined };
};

const enrich = async (orders) => {
    if (!orders.length) return [];
    return Promise.all(orders.map(async (o) => ({
        ...o,
        items: await orderItemModel.findByOrderId(o.id),
        logs:  await orderLogModel.findByOrderId(o.id),
    })));
};

// get all
export const fetchAllOrders = async () => {
    const orders = await orderModel.fetch();
    return enrich(orders);
};

export const fetchOrdersByUser = async (userId) => {
    const orders = await orderModel.findOrdersByUser(userId);
    return enrich(orders);
};

export const fetchOrdersByRider = async (riderId) => {
    const orders = await orderModel.findOrdersByRider(riderId);
    return enrich(orders);
};

// insert
export const placeOrder = async (userId, customerName, body) => {
    if (!body.address) {
        throw new Error('Delivery address is required.');
    }

    if (!body.want_date) {
        throw new Error('Preferred delivery date is required.');
    }

    if (!body.items || !body.items.length) {
        throw new Error('No items in cart.');
    }

    if (body.want_date < today()) {
        throw new Error('Choose today or a later date.');
    }

    let subtotal = 0;
    const enrichedItems = [];

    for (const { item_id, quantity } of body.items) {
        const existing = await itemModel.findItemById(item_id);

        if (!existing.length || existing[0].deleted) {
            throw new Error(`Item #${item_id} is not available.`);
        }

        if (!existing[0].available) {
            throw new Error(`"${existing[0].name}" is currently unavailable.`);
        }

        subtotal += Number(existing[0].price) * quantity;

        enrichedItems.push({
            itemId: item_id,
            quantity,
            price: Number(existing[0].price)
        });
    }

    const DELIVERY_FEES = {
        'Puting Bato East': 30,
        'Puting Bato West': 35,
        'Sinisian East': 30,
        'Dila': 45,
        'Caluangan': 50,
        'Sinisian West': 50,
        'Baclas': 60,
        'Coral ni Bacal': 60,
    };

    const barangayMatch = (body.address || '').match(/Barangay:\s*([^|]+)/);
    const barangay = barangayMatch ? barangayMatch[1].trim() : '';
    const fee = DELIVERY_FEES[barangay] ?? 20;
    const rushFee = body.is_rush ? 80 : 0;

    let disc = 0;
    let usedCode = null;

    // validate promo
    if (body.promo_code) {
        const promo = await promoModel.findPromoByCode(
            body.promo_code.toUpperCase()
        );

        if (!promo.length || !promo[0].enabled || promo[0].expires_on <= promoModel.localToday()) {
            throw new PromoError('This promo code is invalid or has expired.', 404);
        }

        if (promo[0].usage_limit && promo[0].used_count >= promo[0].usage_limit) {
            throw new PromoError('This promo code has reached its usage limit.', 409);
        }

        if (promo[0].once_per_user && await promoModel.userAlreadyUsed(promo[0].code, userId)) {
            throw new PromoError('You have already used this promo code.', 409);
        }

        if (subtotal < promo[0].min_order) {
            throw new PromoError(
                `Minimum order for this code is ₱${Number(promo[0].min_order).toFixed(2)}.`
            );
        }

        if (!(await promoModel.claimUse(promo[0].code))) {
            throw new PromoError('This promo code has reached its usage limit.', 409);
        }

        disc = Math.min(subtotal, Math.round(
            promo[0].type === '%'
                ? subtotal * promo[0].value / 100
                : promo[0].value
        ));

        usedCode = promo[0].code;
    }

    const total = subtotal - disc + fee + rushFee;

   let orderId;
    try {
        orderId = await orderModel.insert({
            userId,
            customerName,
            address: body.address,
            wantDate: body.want_date,
            isRush: body.is_rush ? 1 : 0,
            subtotal,
            discount: disc,
            promoCode: usedCode,
            deliveryFee: fee + rushFee,
            total,
        });

    await orderItemModel.insert({
            orderId,
            items: enrichedItems
        });
        await orderLogModel.insert({ 
            orderId, 
            note: 'Order placed by customer' });
    } catch (e) {
        if (usedCode) await promoModel.decrementUsed(usedCode);
        throw e;
    }

    return orderId;
};

// accept
export const acceptOrder = async (id) => {
    const existing = await doesOrderExist(id);

    if (!existing.result) {
        throw new Error('Order does not exist.');
    }

    if (existing.order.status !== 'Pending') {
        throw new Error('Only pending orders can be accepted.');
    }

    await orderModel.update({ id, status: 'Accepted' });
    await orderLogModel.insert({ orderId: id, note: 'Accepted by admin' });

    return 'Order accepted.';
};

// decline orders
export const declineOrder = async (id, reason) => {
    if (!reason || !reason.trim()) {
        throw new Error('Reason is required.');
    }

    const existing = await doesOrderExist(id);

    if (!existing.result) {
        throw new Error('Order does not exist.');
    }

    await orderModel.update({
        id,
        status: 'Declined',
        declineReason: reason.trim()
    });
    await orderLogModel.insert({ 
        orderId: id, 
        note: 'Declined by admin' });
    if (existing.order.promo_code) await promoModel.decrementUsed(existing.order.promo_code);

    return 'Order declined.';
};

// assign rider
export const assignRider = async (id, riderId) => {
    const existingOrder = await doesOrderExist(id);
    if (!existingOrder.result) {
        throw new Error('Order does not exist.');
    }
    if (existingOrder.order.status !== 'Accepted') {
        throw new Error('Only accepted orders can be assigned a rider.');
    }

    const rider = await riderModel.findRiderById(riderId);
    if (!rider.length || rider[0].status !== 'Active') {
        throw new Error('Rider is not available.');
    }

    await orderModel.updateRider(id, riderId);
    await orderLogModel.insert({ orderId: id, note: `Assigned to ${rider[0].name}` });
    return 'Rider assigned.';
}

// confirm payment
export const confirmCash = async (id) => {
    const existing = await doesOrderExist(id);
    if (!existing.result) {
        throw new Error('Order does not exist.');
    }

    await orderModel.updateCash(id);
    await orderLogModel.insert({ orderId: id, note: 'Rider confirmed cash collected' });
    return 'Cash confirmed.';
}

// upload proof
export const uploadProof = async (id, proofImage) => {
    const existing = await doesOrderExist(id);
    if (!existing.result) {
        throw new Error('Order does not exist.');
    }

    await orderModel.updateProof(id, proofImage);
    await orderLogModel.insert({ orderId: id, note: 'Rider uploaded proof of delivery' });
    return 'Proof uploaded.';
}

// mark delivered
export const markDelivered = async (id) => {
    const existing = await doesOrderExist(id);
    if (!existing.result) {
        throw new Error('Order does not exist.');
    }
    if (!existing.order.cash_collected) {
        throw new Error('Cash must be confirmed first.');
    }
    if (!existing.order.proof_image) {
        throw new Error('Proof of delivery must be uploaded first.');
    }

    await orderModel.update({ id, status: 'Delivered' });
    await orderLogModel.insert({ orderId: id, note: 'Rider marked order as delivered' });
    return 'Order delivered.';
}
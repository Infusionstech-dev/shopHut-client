

// The API answers a rejected form with 400, message "Validation failed" and data
// [{ in, field, message }]. Returns { fields, message }: fields are Ant Design setFields entries
// ({ name, errors }) for the fields this form has (`rename` maps API names to form names, e.g.
// { confirmPassword: 'confirm_password' }); message is the first reason, for the toast, or the
// API's message when it named no field.
export const apiFormErrors = (error, fieldNames, rename = {}) => {
    const body = error?.response?.data;
    const list = Array.isArray(body?.data) ? body.data.filter((item) => item?.field && item?.message) : [];
    const byField = {};
    list.forEach((item) => {
        const name = rename[item.field] || item.field;
        if (fieldNames.includes(name)) (byField[name] = byField[name] || []).push(item.message);
    });
    return {
        fields: Object.entries(byField).map(([name, errors]) => ({ name, errors })),
        message: list[0]?.message || body?.message || 'Something went wrong. Please try again.',
    };
};

export function calculateDiscount(sellingPrice, offeredPrice) {
    if (sellingPrice <= 0) throw new Error("Invalid selling price");
    return Math.round(((sellingPrice - offeredPrice) / sellingPrice) * 100);
}

// Whether the offered price is below the regular one. The API sends offered = selling ("2200.00"
// twice) for a product without a sale price; then there is nothing to cross out and no "0%".
export const hasDiscount = (sellingPrice, offeredPrice) =>
    Number(offeredPrice) > 0 && Number(offeredPrice) < Number(sellingPrice);


export const formatDate = (dateString) => {
    const date = new Date(dateString);

    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
};

// "Oct 16, 2026, 02:35 PM" in the shop's time zone, as Django formatted order dates. The v2 API
// sends ISO times in UTC; the shop is in Asia/Dhaka.
export const formatDateTime = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleString('en-US', {
        timeZone: 'Asia/Dhaka',
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
};

export const getLocalToken = () => {
    const tokenKey = "user_token";
    let token = localStorage.getItem(tokenKey);
  
    if (!token) {
      const generateRandomToken = () => {
        const part1 = Math.random().toString(36).substring(2, 12);
        const part2 = Math.random().toString(36).substring(2, 8);
        return `${part1}.${part2}`;
      };
  
      token = generateRandomToken();
      localStorage.setItem(tokenKey, token);
    }
  
    return token;
  };
  

  export function numberFormat(number) {
    return number?.toString()?.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }


  export const addDaysAndFormat = (dateString, daysToAdd) => {
    const date = new Date(dateString);
    date.setDate(date.getDate() + daysToAdd);

    const options = { year: "numeric", month: "short", day: "2-digit" };
    return date.toLocaleDateString("en-US", options);
  };

  // Days from ordering to delivery used for the estimates on the product and tracking pages.
  export const DELIVERY_DAYS = 4;

  // Order steps, in the order of the backend's status numbers (1-5).
  export const ORDER_STEPS = ['Pending', 'Confirmed', 'Picked up', 'On the way', 'Delivered'];

  export const orderStatusLabel = (order) =>
    order?.cancelled ? 'Cancelled' : ORDER_STEPS[(order?.status || 1) - 1] || 'Pending';

  // Sums of prices can pick up floating point noise (0.1 + 0.2); round them for display.
  export const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

  // For text placed in HTML built by hand (the printed invoice).
  export const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

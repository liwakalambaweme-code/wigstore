export const STORE_NAME = 'LACE ATELIER';

export const CONTACT = {
  email: 'hello@example.com',
  instagram: 'https://instagram.com/your_handle',
  tiktok: 'https://www.tiktok.com/@lace_atelier0',
};

// Length groups. Change the numbers here and the whole shop follows.
export const LENGTH_TIERS = [
  { key: 'all',    label: 'All',    min: '',   max: '' },
  { key: 'short',  label: 'Short',  min: 22,   max: 26 },
  { key: 'medium', label: 'Medium', min: 27,   max: 31 },
  { key: 'long',   label: 'Long',   min: 32,   max: '' },
];

// WhatsApp number in international format without + or spaces, e.g. 260971234567
export const WHATSAPP_NUMBER = '260770794388';

export const PAY_METHODS = [
  { value: 'AIRTEL_MONEY',  label: 'Airtel Money',  ready: true },
  { value: 'BANK_TRANSFER', label: 'Bank transfer', ready: true },
  { value: 'MTN_MONEY',     label: 'MTN Money',     ready: false },
];

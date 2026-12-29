// How an amount of money is written everywhere in the game, such as $1,250.
const format = new Intl.NumberFormat('en-US');

export const formatMoney = (amount) => `$${format.format(amount)}`;

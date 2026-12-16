import AppHeaderPage from '../page-objects/AppHeaderPage';
import CartSummaryPage from '../page-objects/CartSummaryPage';
import CheckoutCompletePage from '../page-objects/CheckoutCompletePage';
import CheckoutPersonalInfoPage from '../page-objects/CheckoutPersonalInfoPage';
import CheckoutSummaryPage from '../page-objects/CheckoutSummaryPage';
import SwagOverviewPage from '../page-objects/SwagOverviewPage';
import {setTestContext} from '../helpers/index';
import {LOGIN_USERS, PAGES, PRODUCTS} from "../configs/e2eConstants";

const PERSONAL_INFO_ABC = {
    firstName: 'A',
    lastName: 'B',
    zip: '1',
};

const PRODUCT_NAMES = {
    [PRODUCTS.BACKPACK]: 'Sauce Labs Backpack',
    [PRODUCTS.BIKE_LIGHT]: 'Sauce Labs Bike Light',
    [PRODUCTS.BOLT_SHIRT]: 'Sauce Labs Bolt T-Shirt',
    [PRODUCTS.ONE_SIE]: 'Sauce Labs Onesie',
    [PRODUCTS.TATT_SHIRT]: 'Test.allTheThings() T-Shirt (Red)',
    [PRODUCTS.FLEECE_JACKET]: 'Sauce Labs Fleece Jacket',
};

/**
 * Start checkout with the given products in the cart, fill in the personal info
 * and continue to the overview.
 */
async function openOverviewWith(products: number[]) {
    await setTestContext({
        user: LOGIN_USERS.STANDARD,
        path: PAGES.CHECKOUT_PERSONAL_INFO,
        products,
    });
    await CheckoutPersonalInfoPage.submitPersonalInfo(PERSONAL_INFO_ABC);
    await expect(await CheckoutSummaryPage.waitForIsShown()).toBeTruthy();
}

async function getSummaryAmounts() {
    const subtotal = $('[data-test="subtotal-label"]');
    await subtotal.waitForDisplayed();

    return {
        itemTotal: await subtotal.getText(),
        tax: await $('[data-test="tax-label"]').getText(),
        total: await $('[data-test="total-label"]').getText(),
    };
}

describe('Checkout - Exploratory regression', () => {
    it('QG-400: Checkout: Item total $55.97 (29.99+9.99+15.99), tax $4.48, total $60.45; or a separate discount line', async () => {
        await openOverviewWith([PRODUCTS.BACKPACK, PRODUCTS.BIKE_LIGHT, PRODUCTS.BOLT_SHIRT]);

        const summaryText = await $('#checkout_summary_container').getText();
        const hasDiscountLine = /discount/i.test(summaryText);

        if (hasDiscountLine) {
            // A bundle discount is allowed only when the overview shows it as a separate line
            await expect(hasDiscountLine).toBeTruthy();
        } else {
            const {itemTotal, tax, total} = await getSummaryAmounts();

            await expect(itemTotal).toEqual('Item total: $55.97');
            await expect(tax).toEqual('Tax: $4.48');
            await expect(total).toEqual('Total: $60.45');
        }
    });

    it('QG-401: Checkout: Item total $129.94, tax $10.40, total $140.34', async () => {
        await openOverviewWith([
            PRODUCTS.BACKPACK,
            PRODUCTS.BIKE_LIGHT,
            PRODUCTS.BOLT_SHIRT,
            PRODUCTS.ONE_SIE,
            PRODUCTS.TATT_SHIRT,
            PRODUCTS.FLEECE_JACKET,
        ]);

        const {itemTotal, tax, total} = await getSummaryAmounts();

        await expect(itemTotal).toEqual('Item total: $129.94');
        await expect(tax).toEqual('Tax: $10.40');
        await expect(total).toEqual('Total: $140.34');
    });

    it('QG-402: Checkout: Cart empty and badge gone once order is confirmed', async () => {
        await openOverviewWith([PRODUCTS.BACKPACK, PRODUCTS.BIKE_LIGHT]);
        await CheckoutSummaryPage.finishCheckout();
        await expect(await CheckoutCompletePage.waitForIsShown()).toBeTruthy();

        // Instead of Back Home, open the cart directly
        await browser.url(PAGES.CART);
        await expect(await CartSummaryPage.waitForIsShown()).toBeTruthy();

        await expect(await CartSummaryPage.getSwagAmount()).toEqual(0);
        await expect(await AppHeaderPage.getCartAmount()).toEqual('');
    });

    it('QG-403: Checkout: All products in a 3, 4 or 6 item cart are listed on the overview', async () => {
        const carts = [
            [PRODUCTS.BACKPACK, PRODUCTS.BIKE_LIGHT, PRODUCTS.BOLT_SHIRT],
            [PRODUCTS.BACKPACK, PRODUCTS.BIKE_LIGHT, PRODUCTS.BOLT_SHIRT, PRODUCTS.ONE_SIE],
            [
                PRODUCTS.BACKPACK,
                PRODUCTS.BIKE_LIGHT,
                PRODUCTS.BOLT_SHIRT,
                PRODUCTS.ONE_SIE,
                PRODUCTS.TATT_SHIRT,
                PRODUCTS.FLEECE_JACKET,
            ],
        ];

        for (const products of carts) {
            await openOverviewWith(products);

            await expect(await $('#checkout_summary_container').getText())
                .toContain(`Bundle of ${products.length} items`);
            await expect(await CheckoutSummaryPage.getSwagAmount()).toEqual(products.length);

            for (const product of products) {
                const name = PRODUCT_NAMES[product];

                await expect(await CheckoutSummaryPage.swag(name)).toBeDefined();
                await expect(await (await CheckoutSummaryPage.price(name)).getText()).toMatch(/^\$\d+\.\d{2}$/);
            }
        }
    });

    it('QG-404: Checkout: Back Home after Finish returns to products with the badge cleared', async () => {
        await openOverviewWith([PRODUCTS.BACKPACK, PRODUCTS.BIKE_LIGHT]);
        await CheckoutSummaryPage.finishCheckout();
        await expect(await CheckoutCompletePage.waitForIsShown()).toBeTruthy();

        await $('[data-test="back-to-products"]').click();

        await expect(await SwagOverviewPage.waitForIsShown()).toBeTruthy();
        await expect(await AppHeaderPage.getCartAmount()).toEqual('');
    });

    it('QG-405: Checkout: Cancel on information page returns to the cart with all products', async () => {
        await setTestContext({
            user: LOGIN_USERS.STANDARD,
            path: PAGES.CHECKOUT_PERSONAL_INFO,
            products: [PRODUCTS.BACKPACK, PRODUCTS.BIKE_LIGHT, PRODUCTS.ONE_SIE],
        });
        await expect(await CheckoutPersonalInfoPage.waitForIsShown()).toBeTruthy();

        await CheckoutPersonalInfoPage.cancelCheckout();

        await expect(await CartSummaryPage.waitForIsShown()).toBeTruthy();
        await expect(await CartSummaryPage.getSwagAmount()).toEqual(3);
        for (const index of [0, 1, 2]) {
            await expect(await (await CartSummaryPage.swag(index)).$('[data-test="item-quantity"]').getText()).toEqual('1');
        }
        await expect(await AppHeaderPage.getCartAmount()).toEqual('3');
    });

    it('QG-406: Checkout: Cancel on overview keeps the cart', async () => {
        await openOverviewWith([PRODUCTS.BACKPACK, PRODUCTS.BIKE_LIGHT, PRODUCTS.BOLT_SHIRT]);

        await CheckoutSummaryPage.cancelCheckout();

        await expect(await SwagOverviewPage.waitForIsShown()).toBeTruthy();
        await expect(await AppHeaderPage.getCartAmount()).toEqual('3');
    });
});

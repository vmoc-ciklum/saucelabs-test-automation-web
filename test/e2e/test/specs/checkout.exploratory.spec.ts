import CheckoutPersonalInfoPage from '../page-objects/CheckoutPersonalInfoPage';
import CheckoutSummaryPage from '../page-objects/CheckoutSummaryPage';
import {LOGIN_USERS, PAGES, PERSONAL_INFO, PRODUCTS} from '../configs/e2eConstants';
import {setTestContext} from '../helpers/index';

describe('Checkout - exploratory regression', () => {
  it('QG-198: Checkout: Postal Code is required', async () => {
    await setTestContext({
      user: LOGIN_USERS.STANDARD,
      path: PAGES.CHECKOUT_PERSONAL_INFO,
      products: [PRODUCTS.BACKPACK],
    });
    await CheckoutPersonalInfoPage.submitPersonalInfo(PERSONAL_INFO.NO_POSTAL_CODE);

    await expect(await CheckoutPersonalInfoPage.getErrorMessage()).toEqual('Error: Postal Code is required');
    await expect(await CheckoutPersonalInfoPage.waitForIsShown()).toBeTruthy();
  });

  it('QG-200: Checkout: tax is 8% of the item total for one item', async () => {
    await setTestContext({
      user: LOGIN_USERS.STANDARD,
      path: PAGES.CHECKOUT_PERSONAL_INFO,
      products: [PRODUCTS.BACKPACK],
    });
    await CheckoutPersonalInfoPage.submitPersonalInfo(PERSONAL_INFO.STANDARD);
    await expect(await CheckoutSummaryPage.waitForIsShown()).toBeTruthy();

    const subtotal = $('[data-test="subtotal-label"]');
    await subtotal.waitForDisplayed();
    await expect(await subtotal.getText()).toEqual('Item total: $29.99');
    await expect(await $('[data-test="tax-label"]').getText()).toEqual('Tax: $2.40');
    await expect(await $('[data-test="total-label"]').getText()).toEqual('Total: $32.39');
  });
});

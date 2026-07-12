import { type Page, type Locator, expect } from '@playwright/test';

export class InventoryPage {
  readonly page: Page;
  readonly title: Locator;
  readonly sortDropdown: Locator;
  readonly inventoryItems: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly cartBadge: Locator;
  readonly cartLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.getByTestId('title');
    this.sortDropdown = page.getByTestId('product-sort-container');
    this.inventoryItems = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    this.cartLink = page.getByTestId('shopping-cart-link');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.title).toHaveText('Products');
  }

  // The button's data-test is composed from the product slug,
  // e.g. add-to-cart-sauce-labs-backpack / remove-sauce-labs-backpack.
  // Parameterizing by slug is more robust than positional (.nth) locators,
  // which break if the product order changes.
  async addItemToCart(itemId: string): Promise<void> {
    await this.page.getByTestId(`add-to-cart-${itemId}`).click();
  }

  async removeItemFromCart(itemId: string): Promise<void> {
    await this.page.getByTestId(`remove-${itemId}`).click();
  }

  async sortBy(value: 'az' | 'za' | 'lohi' | 'hilo'): Promise<void> {
    await this.sortDropdown.selectOption(value);
  }

  // SauceDemo does NOT render the badge when the cart is empty (it is absent,
  // not showing "0"). Guarding visibility avoids a read on a missing element.
  async getCartBadgeCount(): Promise<number> {
    if (await this.cartBadge.isVisible()) {
      return Number(await this.cartBadge.textContent());
    }
    return 0;
  }

  async getAllPrices(): Promise<number[]> {
    const texts = await this.itemPrices.allTextContents();
    return texts.map((t) => Number(t.replace('$', '')));
  }

  async getAllNames(): Promise<string[]> {
    return this.itemNames.allTextContents();
  }

  async goToCart(): Promise<void> {
    await this.cartLink.click();
  }

  // Burger menu button has an id but no data-test attribute, so we locate it
  // by its accessible role/name — the correct fallback when no test id exists.
  // (Hierarchy: getByTestId where available → getByRole otherwise.)
  async logout(): Promise<void> {
    await this.page.getByRole('button', { name: 'Open Menu' }).click();
    await this.page.getByTestId('logout-sidebar-link').click();
  }
}
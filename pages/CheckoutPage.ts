import { type Page, type Locator, expect } from '@playwright/test';

export class CheckoutPage {
  readonly page: Page;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly finishButton: Locator;
  readonly errorMessage: Locator;
  readonly confirmationHeader: Locator;

  constructor(page: Page) {
    this.page = page;
    this.firstNameInput = page.getByTestId('firstName');
    this.lastNameInput = page.getByTestId('lastName');
    this.postalCodeInput = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.finishButton = page.getByTestId('finish');
    this.errorMessage = page.getByTestId('error');
    this.confirmationHeader = page.getByTestId('complete-header');
  }

  async fillCustomerInfoFields(firstName: string, lastName: string, zip: string): Promise<void> {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(zip);
  }

  async fillCustomerInfo(firstName: string, lastName: string, zip: string): Promise<void> {
    // Fill + advance. Reuses fillCustomerInfoFields to keep the fill logic DRY.
    await this.fillCustomerInfoFields(firstName, lastName, zip);
    await this.continueButton.click();
  }

  async finishOrder(): Promise<void> {
    await this.finishButton.click();
  }

  // Advance the customer-info step without filling it, to exercise
  // the app's required-field validation from specs.
  async clickContinue(): Promise<void> {
    await this.continueButton.click();
  }

  async expectOrderComplete(): Promise<void> {
    await expect(this.confirmationHeader).toHaveText('Thank you for your order!');
  }

  async expectCheckoutError(expectedText: string): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toContainText(expectedText);
  }

  // Reads back what the customer-info fields currently hold. Used to
  // characterize the error_user defect where Last Name silently drops its value.
  async getCustomerInfoValues(): Promise<{ firstName: string; lastName: string; postalCode: string }> {
    return {
      firstName: await this.firstNameInput.inputValue(),
      lastName: await this.lastNameInput.inputValue(),
      postalCode: await this.postalCodeInput.inputValue(),
    };
  }
}
// page-objects/DashboardPage.js - Dashboard page object
const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');
const logger = require('../utils/logger');

class DashboardPage extends BasePage {
  constructor(driver) {
    super(driver);
    
    // Locators
    this.locators = {
      welcomeMessage: By.css('.flash.success'),
      logoutButton: By.css('a[href="/logout"]'),
      dashboardHeader: By.tagName('h2'),
      userProfile: By.id('user-profile'),
      navigationMenu: By.className('navigation'),
      contentArea: By.id('content')
    };
  }

  // Check if user is logged in
  async isLoggedIn() {
    logger.stepInfo('Checking if user is logged in');
    try {
      return await this.isDisplayed(this.locators.logoutButton);
    } catch (error) {
      return false;
    }
  }

  // Get welcome message
  async getWelcomeMessage() {
    logger.stepInfo('Getting welcome message');
    return await this.getText(this.locators.welcomeMessage);
  }

  // Click logout
  async logout() {
    logger.stepInfo('Logging out');
    await this.click(this.locators.logoutButton);
  }

  // Get dashboard header text
  async getHeaderText() {
    logger.stepInfo('Getting dashboard header text');
    return await this.getText(this.locators.dashboardHeader);
  }

  // Verify dashboard loaded
  async isDashboardLoaded() {
    logger.stepInfo('Verifying dashboard is loaded');
    return await this.isDisplayed(this.locators.contentArea);
  }
}

module.exports = DashboardPage;
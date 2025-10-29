// page-objects/BasePage.js - Base class for all Page Objects
const { By, until } = require('selenium-webdriver');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');
const config = require('../config/testConfig');

class BasePage {
  constructor(driver) {
    this.driver = driver;
    this.timeout = config.test.timeout;
  }

  // Navigate to URL
  async navigateTo(url) {
    logger.stepInfo(`Navigating to: ${url}`);
    await this.driver.get(url);
    await this.waitForPageLoad();
  }

  // Wait for page to load
  async waitForPageLoad() {
    await this.driver.wait(async () => {
      const readyState = await this.driver.executeScript('return document.readyState');
      return readyState === 'complete';
    }, this.timeout);
  }

  // Find element with wait
  async findElement(locator, timeout = this.timeout) {
    logger.stepInfo(`Finding element: ${locator}`);
    try {
      await this.driver.wait(until.elementLocated(locator), timeout);
      const element = await this.driver.findElement(locator);
      await this.driver.wait(until.elementIsVisible(element), timeout);
      return element;
    } catch (error) {
      logger.error(`Element not found: ${locator}`);
      await this.takeScreenshot('element-not-found');
      throw error;
    }
  }

  // Find multiple elements
  async findElements(locator, timeout = this.timeout) {
    logger.stepInfo(`Finding elements: ${locator}`);
    await this.driver.wait(until.elementLocated(locator), timeout);
    return await this.driver.findElements(locator);
  }

  // Click element
  async click(locator) {
    logger.stepInfo(`Clicking element: ${locator}`);
    const element = await this.findElement(locator);
    await element.click();
  }

  // Type text
  async type(locator, text) {
    logger.stepInfo(`Typing into element: ${locator}`);
    const element = await this.findElement(locator);
    await element.clear();
    await element.sendKeys(text);
  }

  // Get text
  async getText(locator) {
    logger.stepInfo(`Getting text from element: ${locator}`);
    const element = await this.findElement(locator);
    return await element.getText();
  }

  // Check if element is displayed
  async isDisplayed(locator) {
    try {
      const element = await this.findElement(locator);
      return await element.isDisplayed();
    } catch (error) {
      return false;
    }
  }

  // Wait for element to disappear
  async waitForElementToDisappear(locator, timeout = this.timeout) {
    logger.stepInfo(`Waiting for element to disappear: ${locator}`);
    await this.driver.wait(until.elementIsNotVisible(
      await this.driver.findElement(locator)
    ), timeout);
  }

  // Take screenshot
  async takeScreenshot(name) {
    try {
      const screenshotsDir = config.reporting.screenshotsDir;
      if (!fs.existsSync(screenshotsDir)) {
        fs.mkdirSync(screenshotsDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/:/g, '-');
      const filename = `${name}-${timestamp}.png`;
      const filepath = path.join(screenshotsDir, filename);

      const screenshot = await this.driver.takeScreenshot();
      fs.writeFileSync(filepath, screenshot, 'base64');
      logger.info(`Screenshot saved: ${filepath}`);

      return filepath;
    } catch (error) {
      logger.error(`Failed to take screenshot: ${error.message}`);
    }
  }

  // Execute JavaScript
  async executeScript(script, ...args) {
    return await this.driver.executeScript(script, ...args);
  }

  // Switch to frame
  async switchToFrame(locator) {
    logger.stepInfo(`Switching to frame: ${locator}`);
    const frame = await this.findElement(locator);
    await this.driver.switchTo().frame(frame);
  }

  // Switch to default content
  async switchToDefaultContent() {
    logger.stepInfo('Switching to default content');
    await this.driver.switchTo().defaultContent();
  }

  // Get page title
  async getTitle() {
    return await this.driver.getTitle();
  }

  // Get current URL
  async getCurrentUrl() {
    return await this.driver.getCurrentUrl();
  }

  // Scroll to element
  async scrollToElement(locator) {
    logger.stepInfo(`Scrolling to element: ${locator}`);
    const element = await this.findElement(locator);
    await this.executeScript('arguments[0].scrollIntoView(true);', element);
  }
}

module.exports = BasePage;
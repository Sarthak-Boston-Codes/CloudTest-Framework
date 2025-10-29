// utils/driverManager.js - WebDriver management and initialization
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const firefox = require('selenium-webdriver/firefox');
const logger = require('./logger');
const config = require('../config/testConfig');

class DriverManager {
  constructor() {
    this.drivers = [];
  }

  // Create driver for specific browser
  async createDriver(browserName = 'chrome', useGrid = true) {
    logger.info(`Creating ${browserName} driver (Grid: ${useGrid})`);

    try {
      let driver;

      if (useGrid) {
        // Connect to Selenium Grid
        driver = await this.createGridDriver(browserName);
      } else {
        // Create local driver
        driver = await this.createLocalDriver(browserName);
      }

      this.drivers.push(driver);
      logger.info(`${browserName} driver created successfully`);
      return driver;
    } catch (error) {
      logger.error(`Failed to create ${browserName} driver: ${error.message}`);
      throw error;
    }
  }

  // Create driver connected to Selenium Grid
  async createGridDriver(browserName) {
    const capabilities = this.getBrowserCapabilities(browserName);
    
    const driver = await new Builder()
      .usingServer(config.selenium.hubUrl)
      .withCapabilities(capabilities)
      .build();

    await driver.manage().window().maximize();
    await driver.manage().setTimeouts({
      implicit: config.test.timeout,
      pageLoad: config.test.timeout,
      script: config.test.timeout
    });

    return driver;
  }

  // Create local driver
  async createLocalDriver(browserName) {
    let driver;

    switch (browserName.toLowerCase()) {
      case 'chrome':
        const chromeOptions = new chrome.Options();
        chromeOptions.addArguments('--start-maximized');
        chromeOptions.addArguments('--disable-notifications');
        chromeOptions.addArguments('--disable-popup-blocking');
        
        driver = await new Builder()
          .forBrowser('chrome')
          .setChromeOptions(chromeOptions)
          .build();
        break;

      case 'firefox':
        const firefoxOptions = new firefox.Options();
        firefoxOptions.addArguments('--start-maximized');
        
        driver = await new Builder()
          .forBrowser('firefox')
          .setFirefoxOptions(firefoxOptions)
          .build();
        break;

      default:
        throw new Error(`Unsupported browser: ${browserName}`);
    }

    await driver.manage().setTimeouts({
      implicit: config.test.timeout,
      pageLoad: config.test.timeout,
      script: config.test.timeout
    });

    return driver;
  }

  // Get browser capabilities for Grid
  getBrowserCapabilities(browserName) {
    const browserConfig = config.selenium.browsers.find(
      b => b.name.toLowerCase() === browserName.toLowerCase()
    );

    if (!browserConfig) {
      throw new Error(`Browser configuration not found for: ${browserName}`);
    }

    return {
      browserName: browserConfig.name,
      platformName: browserConfig.platform
    };
  }

  // Create multiple drivers for parallel execution
  async createParallelDrivers(browsers = ['chrome', 'firefox']) {
    logger.info(`Creating ${browsers.length} parallel drivers`);
    const driverPromises = browsers.map(browser => this.createDriver(browser));
    return await Promise.all(driverPromises);
  }

  // Quit specific driver
  async quitDriver(driver) {
    try {
      if (driver) {
        await driver.quit();
        this.drivers = this.drivers.filter(d => d !== driver);
        logger.info('Driver quit successfully');
      }
    } catch (error) {
      logger.error(`Error quitting driver: ${error.message}`);
    }
  }

  // Quit all drivers
  async quitAllDrivers() {
    logger.info('Quitting all drivers');
    const quitPromises = this.drivers.map(driver => {
      return driver.quit().catch(err => {
        logger.error(`Error quitting driver: ${err.message}`);
      });
    });

    await Promise.all(quitPromises);
    this.drivers = [];
    logger.info('All drivers quit successfully');
  }

  // Get active driver count
  getActiveDriverCount() {
    return this.drivers.length;
  }
}

module.exports = new DriverManager();
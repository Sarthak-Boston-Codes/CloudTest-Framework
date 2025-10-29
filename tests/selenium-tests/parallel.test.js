// tests/selenium-tests/parallel.test.js - Parallel execution tests across browsers
const { expect } = require('chai');
const driverManager = require('../../utils/driverManager');
const LoginPage = require('../../page-objects/LoginPage');
const DashboardPage = require('../../page-objects/DashboardPage');
const logger = require('../../utils/logger');

describe('Parallel Execution Tests - Multi Browser', function() {
  this.timeout(120000);

  after(async function() {
    await driverManager.quitAllDrivers();
  });

  it('TC_PARALLEL_001 - Should execute login test in parallel on Chrome and Firefox', async function() {
    logger.info('---------- PARALLEL TEST EXECUTION STARTED ----------');
    
    const startTime = Date.now();
    
    // Create test function
    const executeLoginTest = async (browserName) => {
      logger.info(`Starting test on ${browserName}`);
      const driver = await driverManager.createDriver(browserName, true);
      const loginPage = new LoginPage(driver);
      const dashboardPage = new DashboardPage(driver);
      
      try {
        await loginPage.navigate();
        await loginPage.login('tomsmith', 'SuperSecretPassword!');
        
        const isLoggedIn = await dashboardPage.isLoggedIn();
        const welcomeMessage = await dashboardPage.getWelcomeMessage();
        
        logger.info(`${browserName} - Login successful`);
        
        return {
          browser: browserName,
          success: isLoggedIn && welcomeMessage.includes('You logged into'),
          duration: Date.now() - startTime
        };
      } catch (error) {
        logger.error(`${browserName} - Test failed: ${error.message}`);
        await loginPage.takeScreenshot(`parallel-failed-${browserName}`);
        throw error;
      } finally {
        await driverManager.quitDriver(driver);
      }
    };

    // Execute tests in parallel
    const browsers = ['chrome', 'firefox'];
    const results = await Promise.all(
      browsers.map(browser => executeLoginTest(browser))
    );

    const endTime = Date.now();
    const totalDuration = (endTime - startTime) / 1000;

    // Verify all tests passed
    results.forEach(result => {
      expect(result.success).to.be.true;
      logger.info(`${result.browser} - Test completed successfully`);
    });

    logger.info(`Total parallel execution time: ${totalDuration} seconds`);
    logger.info(`Tests executed on ${results.length} browsers simultaneously`);
    logger.info('----------- PARALLEL TEST EXECUTION COMPLETED -----------');
    
    // Expected: Parallel execution should be faster than sequential
    expect(totalDuration).to.be.lessThan(60);
  });

  it('TC_PARALLEL_002 - Should verify same functionality across multiple browsers', async function() {
    logger.info('Cross-browser compatibility test started');
    
    const verifyPageTitle = async (browserName) => {
      const driver = await driverManager.createDriver(browserName, true);
      const loginPage = new LoginPage(driver);
      
      try {
        await loginPage.navigate();
        const title = await loginPage.getTitle();
        
        logger.info(`${browserName} - Page title: ${title}`);
        
        return {
          browser: browserName,
          title: title
        };
      } finally {
        await driverManager.quitDriver(driver);
      }
    };

    const browsers = ['chrome', 'firefox'];
    const results = await Promise.all(
      browsers.map(browser => verifyPageTitle(browser))
    );

    // Verify all browsers get the same page title
    const uniqueTitles = [...new Set(results.map(r => r.title))];
    expect(uniqueTitles.length).to.equal(1);
    expect(uniqueTitles[0]).to.include('The Internet');
    
    logger.info('Cross-browser compatibility verified - Test passed');
  });
});
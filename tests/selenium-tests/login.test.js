// tests/selenium-tests/login.test.js - Login functionality tests
const { expect } = require('chai');
const driverManager = require('../../utils/driverManager');
const LoginPage = require('../../page-objects/LoginPage');
const DashboardPage = require('../../page-objects/DashboardPage');
const logger = require('../../utils/logger');

describe('Login Functionality Tests', function() {
  this.timeout(60000);
  let driver;
  let loginPage;
  let dashboardPage;

  // Setup before all tests
  before(async function() {
    logger.info('---------- LOGIN TEST SUITE STARTED ----------');
  });

  // Setup before each test
  beforeEach(async function() {
    logger.testStart(this.currentTest.title);
    driver = await driverManager.createDriver('chrome', true);
    loginPage = new LoginPage(driver);
    dashboardPage = new DashboardPage(driver);
  });

  // Cleanup after each test
  afterEach(async function() {
    const testStatus = this.currentTest.state || 'unknown';
    logger.testEnd(this.currentTest.title, testStatus);
    
    if (testStatus === 'failed') {
      await loginPage.takeScreenshot(`failed-${this.currentTest.title}`);
    }
    
    await driverManager.quitDriver(driver);
  });

  // Cleanup after all tests
  after(async function() {
    logger.info('----------- LOGIN TEST SUITE COMPLETED -----------');
  });

  // Test 1: Successful login
  it('TC001 - Should login successfully with valid credentials', async function() {
    await loginPage.navigate();
    await loginPage.login('tomsmith', 'SuperSecretPassword!');
    
    const isLoggedIn = await dashboardPage.isLoggedIn();
    expect(isLoggedIn).to.be.true;
    
    const welcomeMessage = await dashboardPage.getWelcomeMessage();
    expect(welcomeMessage).to.include('You logged into a secure area!');
    
    logger.info('Login successful - Test passed');
  });

  // Test 2: Login with invalid username
  it('TC002 - Should show error with invalid username', async function() {
    await loginPage.navigate();
    await loginPage.login('invaliduser', 'SuperSecretPassword!');
    
    const isErrorDisplayed = await loginPage.isErrorDisplayed();
    expect(isErrorDisplayed).to.be.true;
    
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage).to.include('Your username is invalid!');
    
    logger.info('Error message displayed correctly - Test passed');
  });

  // Test 3: Login with invalid password
  it('TC003 - Should show error with invalid password', async function() {
    await loginPage.navigate();
    await loginPage.login('tomsmith', 'wrongpassword');
    
    const isErrorDisplayed = await loginPage.isErrorDisplayed();
    expect(isErrorDisplayed).to.be.true;
    
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage).to.include('Your password is invalid!');
    
    logger.info('Error message displayed correctly - Test passed');
  });

  // Test 4: Login with empty credentials
  it('TC004 - Should show error with empty credentials', async function() {
    await loginPage.navigate();
    await loginPage.login('', '');
    
    const isErrorDisplayed = await loginPage.isErrorDisplayed();
    expect(isErrorDisplayed).to.be.true;
    
    logger.info('Error displayed for empty credentials - Test passed');
  });

  // Test 5: Verify login form is displayed
  it('TC005 - Should display login form elements', async function() {
    await loginPage.navigate();
    
    const isFormDisplayed = await loginPage.isLoginFormDisplayed();
    expect(isFormDisplayed).to.be.true;
    
    const pageTitle = await loginPage.getTitle();
    expect(pageTitle).to.include('The Internet');
    
    logger.info('Login form displayed correctly - Test passed');
  });
});
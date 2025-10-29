// page-objects/LoginPage.js - Login page object
const { By } = require('selenium-webdriver');
const BasePage = require('./BasePage');
const logger = require('../utils/logger');

class LoginPage extends BasePage {
  constructor(driver) {
    super(driver);
    
    // Locators
    this.locators = {
      usernameInput: By.id('username'),
      passwordInput: By.id('password'),
      loginButton: By.css('button[type="submit"]'),
      errorMessage: By.id('flash'),
      loginForm: By.id('login'),
      rememberMeCheckbox: By.id('remember-me'),
      forgotPasswordLink: By.linkText('Forgot Password?')
    };
  }

  // Navigate to login page
  async navigate() {
    logger.stepInfo('Navigating to login page');
    await this.navigateTo('https://the-internet.herokuapp.com/login');
  }

  // Enter username
  async enterUsername(username) {
    logger.stepInfo(`Entering username: ${username}`);
    await this.type(this.locators.usernameInput, username);
  }

  // Enter password
  async enterPassword(password) {
    logger.stepInfo('Entering password');
    await this.type(this.locators.passwordInput, password);
  }

  // Click login button
  async clickLogin() {
    logger.stepInfo('Clicking login button');
    await this.click(this.locators.loginButton);
  }

  // Complete login
  async login(username, password) {
    logger.stepInfo(`Logging in with username: ${username}`);
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.clickLogin();
  }

  // Get error message
  async getErrorMessage() {
    logger.stepInfo('Getting error message');
    return await this.getText(this.locators.errorMessage);
  }

  // Check if error message is displayed
  async isErrorDisplayed() {
    return await this.isDisplayed(this.locators.errorMessage);
  }

  // Check if login form is displayed
  async isLoginFormDisplayed() {
    return await this.isDisplayed(this.locators.loginForm);
  }
}

module.exports = LoginPage;
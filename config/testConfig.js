// config/testConfig.js - Central configuration for CloudTest Framework
require('dotenv').config();

const config = {
  // AWS Configuration
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    ec2: {
      instanceType: 't2.medium',
      amiId: 'ami-0c55b159cbfafe1f0', // Ubuntu 20.04 LTS
      securityGroup: 'selenium-grid-sg',
      keyName: 'selenium-key'
    }
  },

  // Selenium Grid Configuration
  selenium: {
    hubUrl: process.env.SELENIUM_HUB_URL || 'http://localhost:4444/wd/hub',
    maxInstances: parseInt(process.env.GRID_MAX_INSTANCES) || 2,
    maxSession: parseInt(process.env.GRID_MAX_SESSION) || 2,
    browsers: [
      {
        name: 'chrome',
        version: '119.0',
        platform: 'linux',
        maxInstances: 5
      },
      {
        name: 'firefox',
        version: '120.0',
        platform: 'linux',
        maxInstances: 5
      }
    ]
  },

  // Test Execution Configuration
  test: {
    timeout: parseInt(process.env.TEST_TIMEOUT) || 30000,
    parallelExecutions: parseInt(process.env.PARALLEL_EXECUTIONS) || 2,
    retryFailedTests: 2,
    screenshotOnFailure: true,
    videoRecording: false
  },

  // MATLAB Test Configuration
  matlab: {
    tolerance: parseFloat(process.env.MATLAB_TEST_TOLERANCE) || 0.0001,
    testVectors: parseInt(process.env.MATLAB_TEST_VECTORS) || 500,
    algorithms: [
      'matrix_multiplication',
      'fft_computation',
      'linear_regression',
      'numerical_integration',
      'differential_equations'
    ]
  },

  // Reporting Configuration
  reporting: {
    allureResultsDir: process.env.ALLURE_RESULTS_DIR || './reports/allure-results',
    allureReportDir: process.env.ALLURE_REPORT_DIR || './reports/allure-report',
    screenshotsDir: './reports/screenshots',
    logsDir: './logs'
  },

  // URLs for testing
  testUrls: {
    baseUrl: 'https://example.com',
    loginUrl: 'https://example.com/login',
    dashboardUrl: 'https://example.com/dashboard'
  }
};

module.exports = config;
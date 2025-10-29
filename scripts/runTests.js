// scripts/runTests.js - Main script to execute all tests
const { exec } = require('child_process');
const path = require('path');
const logger = require('../utils/logger');
const testReporter = require('../utils/testReporter');
const config = require('../config/testConfig');

class TestExecutor {
  constructor() {
    this.startTime = null;
    this.endTime = null;
  }

  // Execute all tests
  async executeAllTests() {
    try {
      logger.info('----------- CLOUDTEST FRAMEWORK EXECUTION STARTED -----------');
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`Parallel Executions: ${config.test.parallelExecutions}`);
      logger.info(`Browsers: ${config.selenium.browsers.map(b => b.name).join(', ')}`);
      logger.info('-----------------------------------------------------------\n');

      this.startTime = Date.now();

      // Clean old results
      testReporter.cleanResults();
      testReporter.ensureDirectories();

      // Execute Selenium tests
      logger.info('Step 1: Executing Selenium tests...');
      await this.executeSeleniumTests();

      // Execute MATLAB tests
      logger.info('\nStep 2: Executing MATLAB tests...');
      await this.executeMatlabTests();

      // Add environment info
      testReporter.addEnvironmentInfo();

      // Generate report
      logger.info('\nStep 3: Generating test report...');
      await testReporter.generateReport();

      this.endTime = Date.now();

      // Print summary
      this.printExecutionSummary();

      logger.info('\n----------- CLOUDTEST FRAMEWORK EXECUTION COMPLETED -----------');
      
      return true;
    } catch (error) {
      logger.error(`Test execution failed: ${error.message}`);
      return false;
    }
  }

  // Execute Selenium tests
  executeSeleniumTests() {
    return new Promise((resolve, reject) => {
      const testPath = path.join(__dirname, '../tests/selenium-tests');
      const command = `npx mocha "${testPath}/**/*.test.js" --reporter mocha-allure-reporter --reporter-options targetDir=./reports/allure-results`;
      logger.info(`Executing: ${command}`);

      const child = exec(command, { cwd: path.join(__dirname, '..') });

      child.stdout.on('data', (data) => {
        process.stdout.write(data);
      });

      child.stderr.on('data', (data) => {
        process.stderr.write(data);
      });

      child.on('exit', (code) => {
        if (code === 0) {
          logger.info('Selenium tests completed successfully');
          resolve();
        } else {
          logger.warn(`Selenium tests completed with exit code ${code}`);
          resolve(); // Continue even if some tests fail
        }
      });

      child.on('error', (error) => {
        logger.error(`Selenium test execution error: ${error.message}`);
        reject(error);
      });
    });
  }

  // Execute MATLAB tests
  executeMatlabTests() {
    return new Promise((resolve, reject) => {
      const testPath = path.join(__dirname, '../tests/matlab-tests');
      const command = `npx mocha "${testPath}/**/*.test.js" --reporter mocha-allure-reporter --reporter-options targetDir=./reports/allure-results`;
      logger.info(`Executing: ${command}`);

      const child = exec(command, { cwd: path.join(__dirname, '..') });

      child.stdout.on('data', (data) => {
        process.stdout.write(data);
      });

      child.stderr.on('data', (data) => {
        process.stderr.write(data);
      });

      child.on('exit', (code) => {
        if (code === 0) {
          logger.info('MATLAB tests completed successfully');
          resolve();
        } else {
          logger.warn(`MATLAB tests completed with exit code ${code}`);
          resolve(); // Continue even if some tests fail
        }
      });

      child.on('error', (error) => {
        logger.error(`MATLAB test execution error: ${error.message}`);
        reject(error);
      });
    });
  }

  // Print execution summary
  printExecutionSummary() {
    const duration = ((this.endTime - this.startTime) / 1000).toFixed(2);

    logger.info('\n----------- EXECUTION SUMMARY -----------');
    logger.info(`Total Duration: ${duration} seconds`);
    logger.info(`Start Time: ${new Date(this.startTime).toISOString()}`);
    logger.info(`End Time: ${new Date(this.endTime).toISOString()}`);
    
    // Print test statistics
    testReporter.printTestSummary();
    
    logger.info(`Report Location: ${config.reporting.allureReportDir}`);
    logger.info(`Logs Location: ${config.reporting.logsDir}`);
    logger.info('-----------------------------------------\n');
  }

  // Execute specific test suite
  async executeTestSuite(suiteName) {
    try {
      logger.info(`Executing test suite: ${suiteName}`);
      
      testReporter.cleanResults();
      testReporter.ensureDirectories();

      let testPath;
      if (suiteName === 'selenium') {
        testPath = path.join(__dirname, '../tests/selenium-tests');
        await this.executeSeleniumTests();
      } else if (suiteName === 'matlab') {
        testPath = path.join(__dirname, '../tests/matlab-tests');
        await this.executeMatlabTests();
      } else {
        throw new Error(`Unknown test suite: ${suiteName}`);
      }

      await testReporter.generateReport();
      testReporter.printTestSummary();

      return true;
    } catch (error) {
      logger.error(`Test suite execution failed: ${error.message}`);
      return false;
    }
  }
}

// Main execution
if (require.main === module) {
  const executor = new TestExecutor();
  const args = process.argv.slice(2);
  
  if (args.length > 0 && args[0] === '--suite') {
    const suiteName = args[1];
    executor.executeTestSuite(suiteName).then(success => {
      process.exit(success ? 0 : 1);
    });
  } else {
    executor.executeAllTests().then(success => {
      process.exit(success ? 0 : 1);
    });
  }
}

module.exports = TestExecutor;
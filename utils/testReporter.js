// utils/testReporter.js - Test reporting utilities for Allure
const allure = require('allure-commandline');
const fs = require('fs');
const path = require('path');
const logger = require('./logger');
const config = require('../config/testConfig');

class TestReporter {
  constructor() {
    this.resultsDir = config.reporting.allureResultsDir;
    this.reportDir = config.reporting.allureReportDir;
  }

  // Ensure directories exist
  ensureDirectories() {
    if (!fs.existsSync(this.resultsDir)) {
      fs.mkdirSync(this.resultsDir, { recursive: true });
      logger.info(`Created Allure results directory: ${this.resultsDir}`);
    }

    if (!fs.existsSync(this.reportDir)) {
      fs.mkdirSync(this.reportDir, { recursive: true });
      logger.info(`Created Allure report directory: ${this.reportDir}`);
    }
  }

  // Generate Allure report
  async generateReport() {
    try {
      logger.info('Generating Allure report...');
      
      this.ensureDirectories();

      const generation = allure(['generate', this.resultsDir, '-o', this.reportDir, '--clean']);
      
      return new Promise((resolve, reject) => {
        generation.on('exit', (exitCode) => {
          if (exitCode !== 0) {
            logger.error(`Allure report generation failed with exit code ${exitCode}`);
            reject(new Error(`Report generation failed: ${exitCode}`));
          } else {
            logger.info(`Allure report generated successfully at: ${this.reportDir}`);
            resolve(this.reportDir);
          }
        });

        generation.on('error', (error) => {
          logger.error(`Allure report generation error: ${error.message}`);
          reject(error);
        });
      });
    } catch (error) {
      logger.error(`Failed to generate Allure report: ${error.message}`);
      throw error;
    }
  }

  // Open Allure report in browser
  async openReport() {
    try {
      logger.info('Opening Allure report in browser...');
      
      const reportServer = allure(['open', this.reportDir, '-p', '8080']);
      
      logger.info('Allure report server started at: http://localhost:8080');
      logger.info('Press Ctrl+C to stop the server');

      return new Promise((resolve) => {
        reportServer.on('exit', () => {
          logger.info('Allure report server stopped');
          resolve();
        });
      });
    } catch (error) {
      logger.error(`Failed to open Allure report: ${error.message}`);
      throw error;
    }
  }

  // Clean old results
  cleanResults() {
    try {
      if (fs.existsSync(this.resultsDir)) {
        fs.rmSync(this.resultsDir, { recursive: true, force: true });
        logger.info('Cleaned old Allure results');
      }
      this.ensureDirectories();
    } catch (error) {
      logger.error(`Failed to clean results: ${error.message}`);
    }
  }

  // Get test statistics from results
  getTestStatistics() {
    try {
      const resultsPath = path.join(this.resultsDir);
      
      if (!fs.existsSync(resultsPath)) {
        return null;
      }

      const files = fs.readdirSync(resultsPath);
      const resultFiles = files.filter(f => f.endsWith('-result.json'));

      let stats = {
        total: 0,
        passed: 0,
        failed: 0,
        broken: 0,
        skipped: 0
      };

      resultFiles.forEach(file => {
        const content = JSON.parse(
          fs.readFileSync(path.join(resultsPath, file), 'utf8')
        );
        
        stats.total++;
        
        if (content.status === 'passed') stats.passed++;
        else if (content.status === 'failed') stats.failed++;
        else if (content.status === 'broken') stats.broken++;
        else if (content.status === 'skipped') stats.skipped++;
      });

      return stats;
    } catch (error) {
      logger.error(`Failed to get test statistics: ${error.message}`);
      return null;
    }
  }

  // Print test summary
  printTestSummary() {
    const stats = this.getTestStatistics();
    
    if (!stats) {
      logger.warn('No test statistics available');
      return;
    }

    logger.info('\n---------- TEST EXECUTION SUMMARY ----------');
    logger.info(`Total Tests: ${stats.total}`);
    logger.info(`Passed: ${stats.passed} ✓`);
    logger.info(`Failed: ${stats.failed} ✗`);
    logger.info(`Broken: ${stats.broken}`);
    logger.info(`Skipped: ${stats.skipped}`);
    
    const successRate = stats.total > 0 
      ? ((stats.passed / stats.total) * 100).toFixed(2) 
      : 0;
    logger.info(`Success Rate: ${successRate}%`);
    logger.info('-----------------------------------------\n');

    return stats;
  }

  // Add environment info to report
  addEnvironmentInfo() {
    try {
      const envInfo = {
        'Test Environment': 'CloudTest Framework',
        'Node Version': process.version,
        'Platform': process.platform,
        'Selenium Hub': config.selenium.hubUrl,
        'Parallel Executions': config.test.parallelExecutions,
        'MATLAB Tolerance': config.matlab.tolerance,
        'Test Vectors': config.matlab.testVectors,
        'Timestamp': new Date().toISOString()
      };

      const envFile = path.join(this.resultsDir, 'environment.properties');
      const envContent = Object.entries(envInfo)
        .map(([key, value]) => `${key}=${value}`)
        .join('\n');

      fs.writeFileSync(envFile, envContent);
      logger.info('Environment info added to report');
    } catch (error) {
      logger.error(`Failed to add environment info: ${error.message}`);
    }
  }
}

module.exports = new TestReporter();
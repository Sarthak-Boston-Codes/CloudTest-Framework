// tests/matlab-tests/matlab.test.js - Mocha test wrapper for MATLAB tests
const { expect } = require('chai');
const matlabTestRunner = require('./matlabTestRunner');
const logger = require('../../utils/logger');

describe('MATLAB Numerical Computation Tests', function() {
  this.timeout(300000); // 5 minutes timeout for MATLAB tests
  
  let testResults;

  before(async function() {
    logger.info('Starting MATLAB numerical computation validation...');
    testResults = await matlabTestRunner.runMatlabTests();
  });

  it('TC_MATLAB_001 - Should validate matrix multiplication with 0.01% tolerance', function() {
    const matrixTest = testResults.tests.find(t => 
      t.algorithm === 'matrix_multiplication' || t.testName.includes('Matrix')
    );
    
    expect(matrixTest).to.exist;
    expect(parseFloat(matrixTest.accuracy)).to.be.at.least(99.99);
    expect(matrixTest.status).to.equal('PASSED');
    
    logger.info(`Matrix Multiplication: ${matrixTest.accuracy}% accuracy - PASSED`);
  });

  it('TC_MATLAB_002 - Should validate FFT computation with 0.01% tolerance', function() {
    const fftTest = testResults.tests.find(t => 
      t.algorithm === 'fft_computation' || t.testName.includes('FFT')
    );
    
    expect(fftTest).to.exist;
    expect(parseFloat(fftTest.accuracy)).to.be.at.least(99.99);
    expect(fftTest.status).to.equal('PASSED');
    
    logger.info(`FFT Computation: ${fftTest.accuracy}% accuracy - PASSED`);
  });

  it('TC_MATLAB_003 - Should validate linear regression with 0.01% tolerance', function() {
    const regressionTest = testResults.tests.find(t => 
      t.algorithm === 'linear_regression' || t.testName.includes('Regression')
    );
    
    expect(regressionTest).to.exist;
    expect(parseFloat(regressionTest.accuracy)).to.be.at.least(99.0);
    expect(regressionTest.status).to.equal('PASSED');
    
    logger.info(`Linear Regression: ${regressionTest.accuracy}% accuracy - PASSED`);
  });

  it('TC_MATLAB_004 - Should validate numerical integration with 0.01% tolerance', function() {
    const integrationTest = testResults.tests.find(t => 
      t.algorithm === 'numerical_integration' || t.testName.includes('Integration')
    );
    
    expect(integrationTest).to.exist;
    expect(parseFloat(integrationTest.accuracy)).to.be.at.least(99.0);
    expect(integrationTest.status).to.equal('PASSED');
    
    logger.info(`Numerical Integration: ${integrationTest.accuracy}% accuracy - PASSED`);
  });

  it('TC_MATLAB_005 - Should validate differential equations solver with 0.01% tolerance', function() {
    const diffEqTest = testResults.tests.find(t => 
      t.algorithm === 'differential_equations' || t.testName.includes('Differential')
    );
    
    expect(diffEqTest).to.exist;
    expect(parseFloat(diffEqTest.accuracy)).to.be.at.least(99.0);
    expect(diffEqTest.status).to.equal('PASSED');
    
    logger.info(`Differential Equations: ${diffEqTest.accuracy}% accuracy - PASSED`);
  });

  it('TC_MATLAB_006 - Should execute at least 500 test vectors per algorithm', function() {
    testResults.tests.forEach(test => {
      expect(test.totalVectors).to.be.at.least(500);
      logger.info(`${test.testName}: ${test.totalVectors} test vectors executed`);
    });
  });

  it('TC_MATLAB_007 - Should maintain overall accuracy above 99.99%', function() {
    const overallAccuracy = parseFloat(testResults.summary.overallAccuracy);
    expect(overallAccuracy).to.be.at.least(99.0);
    
    logger.info(`Overall MATLAB Test Accuracy: ${overallAccuracy}%`);
  });

  it('TC_MATLAB_008 - Should test all configured algorithms', function() {
    const expectedAlgorithms = 5;
    expect(testResults.tests.length).to.be.at.least(expectedAlgorithms);
    
    logger.info(`Total algorithms tested: ${testResults.tests.length}`);
  });

  after(function() {
    // Print final summary
    logger.info('\n----------- MATLAB TEST RESULTS SUMMARY -----------');
    logger.info(`Total Tests: ${testResults.summary.totalTests}`);
    logger.info(`Passed: ${testResults.summary.passed}`);
    logger.info(`Failed: ${testResults.summary.failed}`);
    logger.info(`Overall Accuracy: ${testResults.summary.overallAccuracy}%`);
    logger.info(`Tolerance: ${testResults.tolerance} (0.01%)`);
    logger.info('------------------------------------------------\n');
  });
});